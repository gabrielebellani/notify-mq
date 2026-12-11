import {ChannelEnum} from "@/enums/ChannelEnum";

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
    //max 8 attempts, follows Fibonacci series multiplied by 10 to add seconds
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

        this.attempt++
        this.failed_at = now.toISOString()
        this.failure = error instanceof Error ? error.message : String(error)

        const secToAdd = (this.attempt + this.attempt - 1) * 10
        now.setTime(now.getTime() + (secToAdd * 1000))

        this.next_attempt = now.toISOString()
    }

    public hasReachedMaxAttempts() {
        return this.attempt === 8
    }
}