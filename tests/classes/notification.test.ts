import assert from 'node:assert';
import { describe, it } from 'node:test';
import { EmailData } from '@/classes/EmailData';
import { Notification } from '@/classes/Notification';
import { NotificationEvent } from '@/classes/NotificationEvent';

const base = { type: 'welcome', target_id: 'user-1', channels: ['in_app'] };

describe('Notification.initFromEventOrFail', () => {
  describe('service', () => {
    it('should fall back to "default" when neither body nor header set it', () => {
      assert.equal(Notification.initFromEventOrFail(base).service, 'default');
    });

    it('should use the header service when the body does not set it', () => {
      assert.equal(Notification.initFromEventOrFail(base, 'billing').service, 'billing');
    });

    it('should prefer the body service over the header one', () => {
      assert.equal(
        Notification.initFromEventOrFail({ ...base, service: 'auth' }, 'billing').service,
        'auth',
      );
    });

    for (const service of [
      '1svc',
      '-svc',
      'svc.prod',
      '../etc',
      'svc name',
      '<script>',
      '{{x}}',
      '',
      'a'.repeat(65),
    ]) {
      it(`should reject "${service.slice(0, 10)}"`, () => {
        assert.throws(() => Notification.initFromEventOrFail({ ...base, service }));
      });
    }

    it('should validate the header service too', () => {
      assert.throws(() => Notification.initFromEventOrFail(base, '../etc'));
    });

    it('should accept letters, digits, "-" and "_"', () => {
      assert.equal(
        Notification.initFromEventOrFail({ ...base, service: 'My_svc-2' }).service,
        'My_svc-2',
      );
    });
  });

  describe('links', () => {
    it('should accept a single link for every target', () => {
      assert.equal(
        Notification.initFromEventOrFail({ ...base, links: 'https://app.test/n/1' }).links,
        'https://app.test/n/1',
      );
    });

    it('should accept one link per target, including deeplinks and relative paths', () => {
      const links = { browser: '/n/1', app: 'myapp://n/1' };
      assert.deepStrictEqual(Notification.initFromEventOrFail({ ...base, links }).links, links);
    });

    for (const link of [
      'javascript:alert(1)',
      'JavaScript:alert(1)',
      'data:text/html,x',
      '//evil.test',
      'not a link',
    ]) {
      it(`should reject "${link}"`, () => {
        assert.throws(() => Notification.initFromEventOrFail({ ...base, links: link }));
        assert.throws(() =>
          Notification.initFromEventOrFail({ ...base, links: { browser: link } }),
        );
      });
    }

    it('should reject invalid target keys', () => {
      assert.throws(() =>
        Notification.initFromEventOrFail({ ...base, links: { '1app': '/n/1', 'a b': '/n/2' } }),
      );
    });

    it('should drop a __proto__ target key', () => {
      const links = Notification.initFromEventOrFail({
        ...base,
        links: JSON.parse('{"__proto__": "/n/1"}'),
      }).links;
      assert.equal(Object.hasOwn(links as object, '__proto__'), false);
    });
  });

  it('should keep the whole payload', () => {
    const payload = { name: 'Mario', nested: { a: 1 } };
    assert.deepStrictEqual(Notification.initFromEventOrFail({ ...base, payload }).payload, payload);
  });

  it('should require the email data when the email channel is requested', () => {
    assert.throws(
      () => Notification.initFromEventOrFail({ ...base, channels: ['email'] }),
      /email/,
    );
  });

  it('should reject invalid recipients', () => {
    assert.throws(() =>
      Notification.initFromEventOrFail({
        ...base,
        channels: ['email'],
        email: { recipients: { to: 'nope' } },
      }),
    );
  });

  it('should reject CR/LF in the sender', () => {
    const email = { recipients: { to: 'to@test.it' }, from: 'a@test.it\r\nBcc: x@evil.test' };
    assert.throws(() => Notification.initFromEventOrFail({ ...base, channels: ['email'], email }));
  });

  it('should accept only the senders allowed for the notification service', () => {
    global.config = { services: { auth: { email: { 'allowed-senders': ['a@test.it'] } } } } as any;
    const email = { recipients: { to: 'to@test.it' }, from: 'a@test.it' };
    assert.equal(
      Notification.initFromEventOrFail({ ...base, service: 'auth', channels: ['email'], email })
        .email?.from,
      'a@test.it',
    );
    assert.throws(
      () => Notification.initFromEventOrFail({ ...base, channels: ['email'], email }),
      /Sender not allowed/,
    );
    assert.throws(
      () => EmailData.initFromMessageOrFail({ type: 'welcome', service: 'billing', ...email }),
      /Sender not allowed/,
    );
  });

  it('should reject unknown channels', () => {
    assert.throws(() => Notification.initFromEventOrFail({ ...base, channels: ['fax'] }));
  });
});

describe('NotificationEvent', () => {
  it('should pass the message service to every notification without one', () => {
    const event = new NotificationEvent('e-1', [base, { ...base, service: 'auth' }], 'billing');
    assert.deepStrictEqual(
      event.notifications.map((n) => n.service),
      ['billing', 'auth'],
    );
  });
});

describe('EmailData.initFromMessageOrFail', () => {
  it('should rebuild the email data built from a notification', () => {
    const n = Notification.initFromEventOrFail({
      ...base,
      uuid: '0193a0c0-0000-7000-8000-000000000001',
      channels: ['in_app', 'email'],
      payload: { name: 'Mario' },
      email: { recipients: { to: 'to@test.it' } },
    });
    const email = n.toEmailData();

    assert.ok(email instanceof EmailData);
    // the message travels as JSON through the queue
    const message = JSON.parse(JSON.stringify(email));
    const rebuilt = EmailData.initFromMessageOrFail(message);
    assert.ok(rebuilt instanceof EmailData);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(rebuilt)), message);
  });

  it('should keep the log uuid set by a retry', () => {
    const message = {
      type: 'welcome',
      service: 'svc',
      recipients: { to: 'to@test.it' },
      log_uuid: '0193a0c0-0000-7000-8000-000000000002',
    };
    assert.equal(EmailData.initFromMessageOrFail(message).log_uuid, message.log_uuid);
  });

  it('should reject an invalid message', () => {
    assert.throws(() =>
      EmailData.initFromMessageOrFail({
        type: 'welcome',
        service: '../etc',
        recipients: { to: 'nope' },
      }),
    );
  });
});
