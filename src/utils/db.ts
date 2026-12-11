import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import {getConfig} from "@/utils/config";

const MIGRATIONS_DIR = './defaults/db'

let pool: mysql.Pool | undefined

export async function initDatabase() {
    pool = mysql.createPool({...getConnectionOptions(), multipleStatements: true, timezone: 'Z'})
    await pool.query('SELECT 1')
    await runMigrations(pool)
}

export function getDb(): mysql.Pool {
    if (!pool) throw new Error('Database not initialized, call initDatabase() first')
    return pool
}

// Fire-and-forget, failures now are only logged
export function executeInBackground(sql: QueryBuilder|string, values: any[] = []) {
    if(sql instanceof QueryBuilder){
        values = sql.bindings
        sql = sql.query
    }
    getDb().execute(sql, values).catch(err => console.error('Background query failed', err))
}

export async function closeDatabase() {
    await pool?.end()
    pool = undefined
}

export async function runMigrations(db: mysql.Pool) {
    await db.query(`CREATE TABLE IF NOT EXISTS nmq_migrations
                    (
                        name       VARCHAR(255) PRIMARY KEY,
                        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )`)

    const [rows] = await db.query<mysql.RowDataPacket[]>('SELECT name FROM nmq_migrations')
    const applied = new Set(rows.map(r => r.name))

    const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort()
    for (const file of files) {
        if (applied.has(file)) continue

        // ponytail: MySQL DDL auto-commits, so a failing migration can leave partial changes; keep files idempotent (IF NOT EXISTS)
        await db.query(fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'))
        await db.query('INSERT INTO nmq_migrations (name) VALUES (?)', [file])
        console.log(`Applied migration ${file}`)
    }
}

function getConnectionOptions(): mysql.PoolOptions {
    const config = getConfig('database.mysql') as {
        url?: string,
        host: string,
        port: number,
        database: string,
        user: string,
        password: string
    } | undefined

    if (!config) throw new Error('Missing database.mysql configuration')

    if (config.url) {
        return {uri: config.url}
    }

    return {
        host: config.host,
        port: Number(config.port),
        database: config.database,
        user: config.user,
        password: config.password,
    }
}

export function getQuestionMarksPlaceholdersFromArrayValues(values: any[]): string {
    return values.map(() => '?').join(', ')
}

export function getOrderBy(columns: string[], direction: 'asc' | 'desc', allowedColumns: string[], fallback: string[] = ['uuid']) {
    const valid = columns.filter(c => allowedColumns.includes(c))
    return `ORDER BY ${(valid.length ? valid : fallback).map(c => `${c} ${direction}`).join(',')}`
}

export class QueryBuilder {
    private _query: string = ''
    private _values: any[] = []

    constructor(base?: string, bindings?: any[]) {
        this.concat(base ?? '', bindings)
    }

    public concat(chunk: string, bindings?: any[]) {
        this._query = this._query.concat(chunk).concat(" ")
        if (bindings) {
            this._values.push(...bindings)
        }
    }

    public finish() {
        this._query = this._query.concat(';')
    }

    public bind(bind: any) {
        this._values.push(bind)
    }


    get query(): string {
        return this._query;
    }

    get values(): any[] {
        return this._values;
    }

    get bindings(): any[] {
        return this.values
    }
}
// ISO string -> MySQL DATETIME in UTC ('YYYY-MM-DD HH:MM:SS.mmm'), bypasses the driver's local-timezone conversion of Date
export function toUtcDatetime(iso: string | null): string | null {
    return iso ? new Date(iso).toISOString().slice(0, 23).replace('T', ' ') : null
}
