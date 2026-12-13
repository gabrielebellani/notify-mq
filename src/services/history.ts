import {executeInBackground, getDb, getOrderBy, getQuestionMarksPlaceholdersFromArrayValues, QueryBuilder} from "@/utils/db";
import mysql from "mysql2/promise";
import {getListSchema} from "@/controllers/schemas/history.schema";
import {z} from "zod";
import {v7 as uuidv7} from "uuid";

const {TypedParameter: T} = mysql;

export async function getList(data: z.output<typeof getListSchema> & { service: string }) {
    const query = new QueryBuilder(
        'SELECT BIN_TO_UUID(uuid) AS uuid, service, type, payload, links, target_id, created_at, updated_at, read_at FROM nmq_in_app_notifications WHERE target_id = ? AND service = ?',
        [data.target_id, data.service]
    )

    //set additional conditions (AND)
    if (data.read !== undefined) {
        query.concat(`AND read_at IS ${data.read ? 'NOT' : ''} NULL`)
    }
    if (data.read_after) {
        query.concat("AND read_at >= ?", [data.read_after])
    }
    if (data.read_before) {
        query.concat("AND read_at <= ?", [data.read_before])
    }
    if (data.types) {
        const types = data.types.toString().split(';')
        query.concat(`AND type IN (${getQuestionMarksPlaceholdersFromArrayValues(types)})`, types)
    }
    if (data.created_at) {
        query.concat("AND created_at = ?", [data.created_at])
    }
    if (data.created_at_after) {
        query.concat("AND created_at >= ?", [data.created_at_after])
    }
    if (data.created_at_before) {
        query.concat("AND created_at <= ?", [data.created_at_before])
    }

    //sorting
    query.concat(
        getOrderBy(data.sort_by.split(';'), data.sort_order, ['created_at', 'read_at', 'type', 'uuid'], ['created_at'])
    )

    //pagination
    const limit = data.limit && Number(data.limit) > 0 && Number(data.limit) <= 1000 ? Number(data.limit) : 50
    const offset = data.page && Number(data.page) > 0 ? (Number(data.page) - 1) * limit : 0
    query.concat(`LIMIT ?`, [T.INT(limit)])
    query.concat(`OFFSET ?`, [T.INT(offset)])

    return await getDb().execute(query.query, query.values)
}

export async function store(data: any) {
    return (await storeBulk([data]))[0]
}

export async function storeBulk(data: any[]) {
    if (!data.length) return []

    const rows = data.map(row => ({...row, uuid: uuidv7()}))
    const query = new QueryBuilder(
        'INSERT INTO nmq_in_app_notifications (uuid, target_id, service, type, payload, links) VALUES',
        rows.flatMap(row => [row.uuid, row.target_id, row.service, row.type, toJson(row.payload), toJson(row.links)]) //adds immediately all the bindings 'cause they're known
    )
    query.concat(rows.map(() => '(UUID_TO_BIN(?), ?, ?, ?, ?, ?)').join(', '))

    await getDb().execute(query.query, query.values)
    return rows
}

export function markAsRead(uuid: string, service: string, targetId: string) {
    executeInBackground(
        'UPDATE nmq_in_app_notifications SET read_at = NOW() WHERE uuid = UUID_TO_BIN(?) AND service = ? AND target_id = ? AND read_at IS NULL',
        [uuid, service, targetId]
    )
}

export function markAsUnread(uuid: string, service: string, targetId: string) {
    executeInBackground(
        'UPDATE nmq_in_app_notifications SET read_at = NULL WHERE uuid = UUID_TO_BIN(?) AND service = ? AND target_id = ?',
        [uuid, service, targetId]
    )
}

export function markAllAsRead(service: string, targetId: string) {
    executeInBackground(
        'UPDATE nmq_in_app_notifications SET read_at = NOW() WHERE service = ? AND target_id = ? AND read_at IS NULL',
        [service, targetId]
    )
}

function toJson(value: any): string | null {
    return value == null ? null : JSON.stringify(value)
}
