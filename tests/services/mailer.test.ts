import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, beforeEach, describe, it, mock } from 'node:test';

const transportOptions: any[] = [];
let sent: any[] = [];
let failNext: Error | undefined;
const logCalls: string[] = [];

mock.module('@/services/logger', {
  namedExports: {
    logSent: async () => logCalls.push('sent'),
    logFailedAttempt: async () => logCalls.push('failed'),
  },
});

mock.module('nodemailer', {
  defaultExport: {
    createTransport: (options: any) => {
      transportOptions.push(options);
      return {
        sendMail: async (mail: any) => {
          if (failNext) throw failNext;
          sent.push(mail);
          return { messageId: 'msg-1' };
        },
      };
    },
  },
});

global.config = {
  services: { svc: { email: { from: 'default@test.it' } } },
  database: {},
  smtp: { username: 'user', password: 'secret', host: 'smtp.test', port: '465', 'use-ssl': true },
  templates: { dir: fs.mkdtempSync(path.join(os.tmpdir(), 'nmq-templates-')) },
};
fs.writeFileSync(`${(global.config.templates as any).dir}/welcome.it.hbs`, 'Ciao {{ name }}!');
after(() => fs.rmSync((global.config.templates as any).dir, { recursive: true }));

const { send } = await import('@/services/mailer');
const { EmailData } = await import('@/classes/EmailData');

const log = { uuid: 'log-1' } as any;
const data = new EmailData(
  'welcome',
  'svc',
  'noreply@test.it',
  { to: 'to@test.it', cc: ['cc1@test.it', 'cc2@test.it'] },
  'Hello',
  { name: 'Mario' },
  { locale: 'it' },
);

describe('send', () => {
  beforeEach(() => {
    sent = [];
    failNext = undefined;
    logCalls.length = 0;
  });

  it('should send the mail to the given recipients', async () => {
    const info = await send(data, log);

    assert.deepStrictEqual(info, { messageId: 'msg-1' });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].from, 'noreply@test.it');
    assert.equal(sent[0].subject, 'Hello');
    assert.equal(sent[0].html, 'Ciao Mario!');
    assert.equal(sent[0].to, 'to@test.it');
    assert.deepStrictEqual(sent[0].cc, ['cc1@test.it', 'cc2@test.it']);
  });

  it('should send md/txt templates as plain text', async () => {
    fs.writeFileSync(`${(global.config.templates as any).dir}/plain.txt`, 'Ciao {{ name }}!');
    await send(
      new EmailData(
        'plain',
        'svc',
        undefined,
        { to: 'to@test.it' },
        'Hi',
        { name: 'Mario' },
        {
          extension: 'txt',
        },
      ),
      log,
    );
    assert.equal(sent[0].text, 'Ciao Mario!');
    assert.equal(sent[0].html, undefined);
  });

  it('should fall back to the service default sender', async () => {
    await send(
      new EmailData(
        'welcome',
        'svc',
        undefined,
        { to: 'to@test.it' },
        'Hello',
        { name: 'Mario' },
        { locale: 'it' },
      ),
      log,
    );
    assert.equal(sent[0].from, 'default@test.it');
  });

  it('should build the transport from the smtp config only once', async () => {
    await send(data, log);
    await send(data, log);

    assert.equal(transportOptions.length, 1);
    assert.deepStrictEqual(transportOptions[0], {
      host: 'smtp.test',
      port: 465,
      secure: true,
      auth: { user: 'user', pass: 'secret' },
    });
  });

  it('should log the successful delivery', async () => {
    await send(data, log);
    assert.deepStrictEqual(logCalls, ['sent']);
  });

  it('should log the failed attempt and rethrow so the consumer can retry', async () => {
    failNext = new Error('smtp down');
    await assert.rejects(send(data, log), /smtp down/);
    assert.deepStrictEqual(logCalls, ['failed']);
  });
});
