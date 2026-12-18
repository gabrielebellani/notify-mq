import {ChannelEnum} from "@/enums/ChannelEnum";

// Backoff delay (seconds) before next attempt.
export const RETRY_DELAYS_SEC = [0, 10, 60, 300, 900, 1800, 3600, 7200]

export class NotificationLog {
    public uuid: string
    public channel: ChannelEnum
    public service: string
    public type: string
    public payload: any
    public metadata: any | null
    public in_app_uuid: string | null
    public created_at: string
    public sent_at: string | null
    public failed_at: string | null
    public failure: string | null
    //max RETRY_DELAYS_SEC.length attempts;
    public attempt: number = 0
    public next_attempt: string | null


    constructor(uuid: string, channel: ChannelEnum, service: string, type: string, payload: any, metadata: any, in_app_uuid: string | null, created_at: string, sent_at: string | null = null, failed_at: string | null = null, failure: string | null = null, attempt: number = 0, next_attempt: string | null = null) {
        this.uuid = uuid;
        this.channel = channel;
        this.service = service;
        this.type = type;
        this.payload = payload;
        this.metadata = metadata;
        this.in_app_uuid = in_app_uuid;
        this.created_at = created_at;
        this.sent_at = sent_at;
        this.failed_at = failed_at;
        this.failure = failure;
        this.attempt = attempt;
        this.next_attempt = next_attempt;
    }

    public sent() {
        this.attempt++
        this.sent_at = new Date().toISOString()
        this.failure = null
        this.next_attempt = null
    }

    public failedAttempt(error: any) {
        const now = new Date()
        this.failed_at = now.toISOString()
        this.failure = error instanceof Error ? error.message : String(error)

        if(this.hasReachedMaxAttempts()){
            this.next_attempt = null
            return;
        }

        this.attempt++

        const secToAdd = RETRY_DELAYS_SEC[this.attempt]
        now.setTime(now.getTime() + (secToAdd * 1000))

        this.next_attempt = now.toISOString()
    }

    public hasReachedMaxAttempts() {
        return this.attempt >= RETRY_DELAYS_SEC.length
    }
}