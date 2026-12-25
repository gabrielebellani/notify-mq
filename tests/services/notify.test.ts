import assert from 'node:assert';
import { beforeEach, describe, it, mock } from 'node:test';
import type { IOutgoingMessage } from '@/interfaces/IOutgoingMessage';

const IN_APP_UUID = '0193a0c0-0000-7000-8000-000000000001';

const publish = mock.fn(async (_: IOutgoingMessage) => {});
const storeBulk = mock.fn(async (data: any[]) => data.map(() => ({ uuid: IN_APP_UUID })));
mock.module('@/services/publisher', { namedExports: { publish } });
mock.module('@/services/history', {
  namedExports: { storeBulk },
});
const { notify } = await import('@/services/notify');
const { NotificationEvent } = await import('@/classes/NotificationEvent');

const email = { recipients: { to: 'user@test.it' } };

describe('notify', () => {
  beforeEach(() => {
    publish.mock.resetCalls();
    storeBulk.mock.resetCalls();
  });

  it('should publish one email message on the email routing key, linked to the stored in-app', async () => {
    await notify(
      new NotificationEvent('e1', [
        {
          type: 'welcome',
          target_id: 'u1',
          channels: ['in_app', 'email'],
          email,
          payload: { a: 1 },
        },
      ]),
    );

    assert.equal(publish.mock.callCount(), 1);
    const msg = publish.mock.calls[0].arguments[0] as any;
    assert.equal(msg.routingKey, 'nmq_email');
    assert.equal(msg.meta.in_app_id, IN_APP_UUID);
    assert.deepStrictEqual(msg.params, { a: 1 });
    assert.equal(
      'routingKey' in JSON.parse(JSON.stringify(msg)),
      false,
      'routing key must not end up in the body',
    );
  });

  it('should not publish notifications without the email channel', async () => {
    await notify(
      new NotificationEvent('e2', [{ type: 'welcome', target_id: 'u1', channels: ['in_app'] }]),
    );
    assert.equal(publish.mock.callCount(), 0);
  });

  it('should store only in-app notifications, in a single bulk call', async () => {
    await notify(
      new NotificationEvent('e3', [
        { type: 'a', target_id: 'u1', channels: ['in_app'] },
        { type: 'b', target_id: 'u2', channels: ['email'], email },
        { type: 'c', target_id: 'u3', channels: ['in_app', 'email'], email },
      ]),
    );

    assert.equal(storeBulk.mock.callCount(), 1);
    assert.deepStrictEqual(
      storeBulk.mock.calls[0].arguments[0].map((n: any) => n.type),
      ['a', 'c'],
    );
    assert.equal(publish.mock.callCount(), 2);
    assert.equal((publish.mock.calls[0].arguments[0] as any).meta.in_app_id, undefined);
  });

  it('should reject the whole event when a notification is invalid, storing and publishing nothing', async () => {
    assert.throws(
      () =>
        new NotificationEvent('e4', [
          { type: 'a', target_id: 'u1', channels: ['in_app'] },
          { type: 'b', target_id: 'u2', channels: ['email'] }, // email data missing
        ]),
    );
    assert.equal(storeBulk.mock.callCount(), 0);
    assert.equal(publish.mock.callCount(), 0);
  });

  it('should not link an email-only notification to an in-app row, even with a uuid', async () => {
    await notify(
      new NotificationEvent('e6', [
        { type: 'a', target_id: 'u1', channels: ['email'], email, uuid: IN_APP_UUID },
      ]),
    );
    assert.equal((publish.mock.calls[0].arguments[0] as any).meta.in_app_id, undefined);
  });

  it('should use the app_id service for notifications without their own', () => {
    const event = NotificationEvent.initFromMessageOrFail(
      { uuid: 'e7', notifications: [{ type: 'a', target_id: 'u1', channels: ['in_app'] }] },
      'billing',
    );
    assert.equal(event.notifications[0].service, 'billing');
    assert.throws(() => NotificationEvent.initFromMessageOrFail({ uuid: 'e8' }));
  });

  it('should log and skip an email notification without a recipient', async () => {
    const warn = mock.method(console, 'warn', () => {});
    const n = new NotificationEvent('e5', [
      { type: 'a', target_id: 'u1', channels: ['email'], email },
    ]);
    n.notifications[0].email!.recipients.to = '';
    await notify(n);
    assert.equal(publish.mock.callCount(), 0);
    assert.equal(warn.mock.callCount(), 1);
    warn.mock.restore();
  });
});
