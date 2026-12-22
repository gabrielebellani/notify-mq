import assert from 'node:assert';
import { beforeEach, describe, it, mock } from 'node:test';
import mysql from 'mysql2/promise';
import { getListSchema } from '@/controllers/schemas/history.schema';

const { TypedParameter: T } = mysql;

const BASE =
  'SELECT BIN_TO_UUID(uuid) AS uuid, service, type, payload, links, target_id, created_at, updated_at, read_at FROM nmq_in_app_notifications WHERE target_id = ? AND service = ?';

let executed: { sql: string; values: any[] };

const db = await import('@/utils/db');
mock.module('@/utils/db', {
  namedExports: {
    ...db,
    getDb: () => ({
      execute: async (sql: string, values: any[]) => {
        executed = { sql: sql.replace(/\s+/g, ' ').trim(), values };
        return [[{ uuid: '0193a0c0-0000-7000-8000-000000000001' }], []];
      },
    }),
  },
});
const { getList, storeBulk } = await import('@/services/history');

// Mirrors the controller: query string validated by the schema, plus the authenticated service
async function run(query: Record<string, string> = {}) {
  return getList({ ...getListSchema.parse({ target_id: 'user-1', ...query }), service: 'svc' });
}

describe('getList', () => {
  beforeEach(() => (executed = undefined as any));

  it('should filter by target and service with default sorting and pagination', async () => {
    const result = await run();
    assert.equal(executed.sql, `${BASE} ORDER BY created_at desc LIMIT ? OFFSET ?`);
    assert.deepStrictEqual(executed.values, ['user-1', 'svc', T.INT(50), T.INT(0)]);
    assert.deepStrictEqual(result, [[{ uuid: '0193a0c0-0000-7000-8000-000000000001' }], []]);
  });

  it('should only return read notifications when read is true', async () => {
    await run({ read: 'true' });
    assert.match(executed.sql, /AND read_at IS NOT NULL ORDER BY/);
  });

  it('should only return unread notifications when read is false', async () => {
    await run({ read: 'false' });
    assert.match(executed.sql, /AND read_at IS NULL ORDER BY/);
  });

  it('should not filter on read_at when no read filter is given', async () => {
    await run();
    assert.doesNotMatch(executed.sql.slice(BASE.length), /read_at/);
  });

  it('should bind read_at range', async () => {
    await run({ read_after: '2026-01-01', read_before: '2026-02-01' });
    assert.match(executed.sql, /AND read_at >= \? AND read_at <= \? ORDER BY/);
    assert.deepStrictEqual(executed.values.slice(2, 4), [
      new Date('2026-01-01'),
      new Date('2026-02-01'),
    ]);
  });

  it('should bind one placeholder per type', async () => {
    await run({ types: 'welcome;invoice;reminder' });
    assert.match(executed.sql, /AND type IN \(\?, \?, \?\) ORDER BY/);
    assert.deepStrictEqual(executed.values.slice(2, 5), ['welcome', 'invoice', 'reminder']);
  });

  it('should bind a single type', async () => {
    await run({ types: 'welcome' });
    assert.match(executed.sql, /AND type IN \(\?\) ORDER BY/);
    assert.deepStrictEqual(executed.values.slice(2, 3), ['welcome']);
  });

  it('should bind created_at filters', async () => {
    await run({
      created_at: '2026-01-01',
      created_at_after: '2025-01-01',
      created_at_before: '2027-01-01',
    });
    assert.match(
      executed.sql,
      /AND created_at = \? AND created_at >= \? AND created_at <= \? ORDER BY/,
    );
    assert.deepStrictEqual(executed.values.slice(2, 5), [
      new Date('2026-01-01'),
      new Date('2025-01-01'),
      new Date('2027-01-01'),
    ]);
  });

  it('should keep bindings aligned with placeholders when combining filters', async () => {
    await run({
      read: 'true',
      read_after: '2026-01-01',
      types: 'a;b',
      created_at_before: '2027-01-01',
      page: '2',
      limit: '10',
    });
    assert.equal(executed.sql.split('?').length - 1, executed.values.length);
    assert.deepStrictEqual(executed.values, [
      'user-1',
      'svc',
      new Date('2026-01-01'),
      'a',
      'b',
      new Date('2027-01-01'),
      T.INT(10),
      T.INT(10),
    ]);
  });

  it('should sort by multiple whitelisted columns ascending', async () => {
    await run({ sort_by: 'type;uuid', sort_order: 'asc' });
    assert.match(executed.sql, /ORDER BY type asc,uuid asc LIMIT/);
  });

  it('should drop non-whitelisted sort columns', async () => {
    await run({ sort_by: 'read_at;payload;uuid; DROP TABLE nmq_in_app_notifications' });
    assert.match(executed.sql, /ORDER BY read_at desc,uuid desc LIMIT/);
    assert.doesNotMatch(executed.sql.slice(BASE.length), /DROP|payload/);
  });

  it('should fall back to created_at when no sort column is whitelisted', async () => {
    await run({ sort_by: 'payload' });
    assert.match(executed.sql, /ORDER BY created_at desc LIMIT/);
  });

  it('should compute offset from page and limit', async () => {
    await run({ page: '3', limit: '20' });
    assert.deepStrictEqual(executed.values.slice(-2), [T.INT(20), T.INT(40)]);
  });
});

describe('storeBulk', () => {
  beforeEach(() => (executed = undefined as any));

  const notification = (n: number) => ({
    target_id: `user-${n}`,
    service: 'svc',
    type: 'welcome',
    payload: { n },
    links: `/n/${n}`,
  });

  it('should insert one row per notification with binary uuids and aligned bindings', async () => {
    const input = [notification(1), notification(2)];
    const rows = await storeBulk(input);

    assert.equal(
      executed.sql,
      'INSERT INTO nmq_in_app_notifications (uuid, target_id, service, type, payload, links) VALUES (UUID_TO_BIN(?), ?, ?, ?, ?, ?), (UUID_TO_BIN(?), ?, ?, ?, ?, ?)',
    );
    assert.deepStrictEqual(executed.values, [
      rows[0].uuid,
      'user-1',
      'svc',
      'welcome',
      '{"n":1}',
      '"/n/1"',
      rows[1].uuid,
      'user-2',
      'svc',
      'welcome',
      '{"n":2}',
      '"/n/2"',
    ]);
    assert.match(rows[0].uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/);
    assert.notEqual(rows[0].uuid, rows[1].uuid);
    assert.equal('uuid' in input[0], false, 'input objects must not be mutated');
  });

  it('should not query the database for an empty list', async () => {
    assert.deepStrictEqual(await storeBulk([]), []);
    assert.equal(executed, undefined);
  });
});
