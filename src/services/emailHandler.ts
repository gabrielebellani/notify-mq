import type {EmailData} from "@/classes/EmailData";
import {NotificationLog, RETRY_DELAYS_SEC} from "@/classes/NotificationLog";
import {ChannelEnum} from "@/enums/ChannelEnum";
import {createLog, getLog} from "@/services/logger";
import {send} from "@/services/mailer";

/**
 * What the consumer must do with the message:
 * - 'ack': done (sent, or already sent by a previous delivery)
 * - {retry}: republish `msg` (it now carries `log_uuid`) on the delay queue for `retry` ms, then ack
 * - 'dead': no attempts left, send it to the dead-letter queue
 */
export type EmailOutcome = 'ack' | 'dead' | { retry: number, log: NotificationLog }

export async function handleEmail(msg: EmailData): Promise<EmailOutcome> {
    const log = msg.log_uuid
        ? await getLog(msg.log_uuid)
        : await createLog(ChannelEnum.EMAIL, msg.service, msg.type, msg.params, msg.meta, msg.meta?.in_app_id ?? null)
    msg.log_uuid = log.uuid // a retry reuses this log instead of creating a new one

    if (log.sent_at) return 'ack' // redelivery of an email that already went out
    if (log.hasReachedMaxAttempts()) return 'dead'

    try {
        await send(msg, log)
        return 'ack'
    } catch {
        if (log.hasReachedMaxAttempts()) return 'dead'
        // min 1: if the failed attempt could not be logged, still never retry immediately
        return {retry: RETRY_DELAYS_SEC[Math.max(log.attempt, 1)] * 1000, log}
    }
}
