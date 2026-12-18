import {describe, it} from "node:test";
import assert from "node:assert";
import {NotificationLog, RETRY_DELAYS_SEC} from "@/classes/NotificationLog";
import {ChannelEnum} from "@/enums/ChannelEnum";

const newLog = (attempt = 0) =>
    new NotificationLog('l', ChannelEnum.EMAIL, 's', 't', {}, null, null, new Date().toISOString(), null, null, null, attempt)

describe('NotificationLog', () => {
    it('should schedule the next attempt using the delay of the new attempt number', () => {
        const log = newLog()
        const before = Date.now()
        log.failedAttempt(new Error('x'))
        assert.equal(log.attempt, 1)
        const delay = new Date(log.next_attempt!).getTime() - before
        assert.ok(Math.abs(delay - RETRY_DELAYS_SEC[1] * 1000) < 1000)
    })

    it('should not schedule anything on the last allowed attempt', () => {
        const log = newLog(RETRY_DELAYS_SEC.length - 1)
        log.failedAttempt(new Error('x'))
        assert.equal(log.hasReachedMaxAttempts(), true)
        assert.equal(log.next_attempt, null)
    })

    it('should only record the failure once max attempts are reached', () => {
        const log = newLog(RETRY_DELAYS_SEC.length)
        log.failedAttempt(new Error('late'))
        assert.equal(log.attempt, RETRY_DELAYS_SEC.length)
        assert.equal(log.failure, 'late')
        assert.ok(log.failed_at)
    })
})
