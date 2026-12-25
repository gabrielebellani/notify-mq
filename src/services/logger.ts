import type mysql from 'mysql2/promise';
import { v7 as uuidv7 } from 'uuid';
import { NotificationLog } from '@/classes/NotificationLog';
import type { ChannelEnum } from '@/enums/ChannelEnum';
import { getDb, toUtcDatetime } from '@/utils/db';

export async function createLog(
  channel: ChannelEnum,
  service: string,
  type: string,
  payload: any,
  metadata: any,
  inAppUUID: string | null,
) {
  const log = new NotificationLog(
    uuidv7(),
    channel,
    service,
    type,
    payload,
    metadata,
    inAppUUID,
    new Date().toISOString(),
  );

  await getDb().execute(
    'INSERT INTO nmq_notification_log (uuid, channel, service, type, payload, metadata, in_app_uuid, created_at) VALUES (UUID_TO_BIN(?), ?, ?, ?, ?, ?, UUID_TO_BIN(?), ?)',
    [
      log.uuid,
      log.channel,
      log.service,
      log.type,
      log.payload == null || typeof log.payload === 'string'
        ? (log.payload ?? null)
        : JSON.stringify(log.payload),
      log.metadata == null ? null : JSON.stringify(log.metadata),
      log.in_app_uuid,
      toUtcDatetime(log.created_at),
    ],
  );

  return log;
}

/** Reloads the log of a previous attempt (retry of an email already logged) */
export async function getLog(uuid: string) {
  const [rows] = await getDb().execute<mysql.RowDataPacket[]>(
    'SELECT BIN_TO_UUID(uuid) AS uuid, channel, service, type, payload, metadata, BIN_TO_UUID(in_app_uuid) AS in_app_uuid, created_at, sent_at, failed_at, failure, attempt, next_attempt FROM nmq_notification_log WHERE uuid = UUID_TO_BIN(?)',
    [uuid],
  );
  const r = rows[0];
  if (!r) throw new Error(`Notification log ${uuid} not found`);

  const iso = (d: Date | null) => (d ? new Date(d).toISOString() : null); // the pool runs in UTC
  return new NotificationLog(
    r.uuid,
    r.channel,
    r.service,
    r.type,
    parsePayload(r.payload),
    r.metadata,
    r.in_app_uuid,
    iso(r.created_at)!,
    iso(r.sent_at),
    iso(r.failed_at),
    r.failure,
    r.attempt,
    iso(r.next_attempt),
  );
}

function parsePayload(payload: string | null) {
  try {
    return payload == null ? null : JSON.parse(payload);
  } catch {
    return payload; // createLog stores string payloads as they are
  }
}

export async function logFailedAttempt(log: NotificationLog, error: Error) {
  log.failedAttempt(error);

  await update(log);

  return log;
}

export async function logSent(log: NotificationLog) {
  log.sent();

  await update(log);

  return log;
}

async function update(log: NotificationLog) {
  await getDb().execute(
    'UPDATE nmq_notification_log SET sent_at = ?, failed_at = ?, failure = ?, attempt = ?, next_attempt = ? WHERE uuid = UUID_TO_BIN(?)',
    [
      toUtcDatetime(log.sent_at),
      toUtcDatetime(log.failed_at),
      log.failure,
      log.attempt,
      toUtcDatetime(log.next_attempt),
      log.uuid,
    ],
  );
}
