import {describe, it, mock, beforeEach} from "node:test";
import assert from "node:assert";
import {NotificationLog, RETRY_DELAYS_SEC} from "@/classes/NotificationLog";
import {ChannelEnum} from "@/enums/ChannelEnum";

const newLog = (attempt = 0, sentAt: string | null = null) =>
    new NotificationLog('log-1', ChannelEnum.EMAIL, 'svc', 'welcome', {}, null, null, new Date().toISOString(), sentAt, null, null, attempt)

let stored: NotificationLog
let failWith: Error | undefined

const createLog = mock.fn(async () => stored)
const getLog = mock.fn(async () => stored)
const send = mock.fn(async (_: any, log: NotificationLog) => {
    // same effect as the real mailer: records the outcome on the log
    if (failWith) {
        log.failedAttempt(failWith)
        throw failWith
    }
    log.sent()
})
mock.module('@/services/logger', {namedExports: {createLog, getLog}})
mock.module('@/services/mailer', {namedExports: {send}})

const {handleEmail} = await import('@/services/emailHandler')
const {EmailData} = await import('@/classes/EmailData')

const message = (log_uuid?: string) =>
    new EmailData('welcome', 'svc', undefined, {to: 'to@test.it'}, undefined, {}, undefined, log_uuid)

describe('handleEmail', () => {
    beforeEach(() => {
        stored = newLog()
        failWith = undefined
        createLog.mock.resetCalls()
        getLog.mock.resetCalls()
        send.mock.resetCalls()
    })

    it('should create the log on first delivery, ack, and stamp log_uuid on the message', async () => {
        const msg = message()
        assert.equal(await handleEmail(msg), 'ack')
        assert.equal(createLog.mock.callCount(), 1)
        assert.equal(getLog.mock.callCount(), 0)
        assert.equal(msg.log_uuid, 'log-1')
    })

    it('should reload the existing log on a retry', async () => {
        assert.equal(await handleEmail(message('log-1')), 'ack')
        assert.equal(createLog.mock.callCount(), 0)
        assert.equal(getLog.mock.callCount(), 1)
    })

    it('should ask for a retry with the delay of the attempt, keeping log_uuid on the message', async () => {
        failWith = new Error('smtp down')
        const msg = message()
        assert.deepStrictEqual(await handleEmail(msg), {retry: RETRY_DELAYS_SEC[1] * 1000})
        assert.equal(msg.log_uuid, 'log-1')
    })

    it('should use longer delays as attempts grow', async () => {
        failWith = new Error('smtp down')
        stored = newLog(3)
        assert.deepStrictEqual(await handleEmail(message('log-1')), {retry: RETRY_DELAYS_SEC[4] * 1000})
    })

    it('should be dead after the last allowed attempt fails', async () => {
        failWith = new Error('smtp down')
        stored = newLog(RETRY_DELAYS_SEC.length - 1)
        assert.equal(await handleEmail(message('log-1')), 'dead')
        assert.equal(stored.next_attempt, null)
    })

    it('should not send again when the log has no attempts left', async () => {
        stored = newLog(RETRY_DELAYS_SEC.length)
        assert.equal(await handleEmail(message('log-1')), 'dead')
        assert.equal(send.mock.callCount(), 0)
    })

    it('should ack without sending when the email was already sent', async () => {
        stored = newLog(1, new Date().toISOString())
        assert.equal(await handleEmail(message('log-1')), 'ack')
        assert.equal(send.mock.callCount(), 0)
    })
})
