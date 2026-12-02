import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import {getConfig} from "@/utils/config";

const MIGRATIONS_DIR = './defaults/db'

let pool: mysql.Pool | undefined

export async function initDatabase() {
    pool = mysql.createPool({...getConnectionOptions(), multipleStatements: true})
    await pool.query('SELECT 1')
    await runMigrations(pool)
}

export function getDb(): mysql.Pool {
    if (!pool) throw new Error('Database not initialized, call initDatabase() first')
    return pool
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
