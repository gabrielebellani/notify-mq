import {z} from "zod";
import {serviceSchema} from "@/classes/schemas";
import {TEMPLATE_EXTENSIONS, type TemplateExtension} from "@/templating/loader";
import type {IOutgoingMessage} from "@/interfaces/IOutgoingMessage";
import {ChannelEnum} from "@/enums/ChannelEnum";
import {RoutingKeyMap} from "@/enums/RoutingKeyEnum";
import {getServiceConfig} from "@/utils/config";
import {ConsumeMessage} from "amqplib";

export const emailSchema = z.object({
    recipients: z.object({
        to: z.email(),
        cc: z.array(z.email()).optional(),
    }),
    subject: z.string().trim().max(998).optional(),
    from: z.string().trim().min(1).optional(),
    meta: z.object({
        extension: z.enum(TEMPLATE_EXTENSIONS).optional(),
    }).optional(),
})

export function isAllowedSender(service: string, from: string): boolean {
    return getServiceConfig<string[]>(service, 'email.allowed-senders', []).includes(from)
}

export function getDefaultSender(service: string): string | undefined {
    return getServiceConfig<string | undefined>(service, 'email.from')
}

/**
 * Internal message published on the email queue: one message = one email to send.
 * `log_uuid` is missing on the first delivery and is set when the message is republished for a retry,
 * so every attempt updates the same nmq_notification_log row instead of creating a new one.
 */
export const emailMessageSchema = emailSchema.extend({
    type: z.string().trim().min(1),
    service: serviceSchema,
    params: z.record(z.string(), z.unknown()).optional(),
    meta: z.object({
        locale: z.string().optional(),
        extension: z.enum(TEMPLATE_EXTENSIONS).optional(),
        in_app_id: z.uuid().optional(),
    }).optional(),
    log_uuid: z.uuid().optional(),
}).refine(m => !m.from || isAllowedSender(m.service, m.from), {
    path: ['from'],
    error: "Sender not allowed for this service",
})

export class EmailData implements IOutgoingMessage {

    get routingKey() {
        return RoutingKeyMap.get(ChannelEnum.EMAIL)
    }

    type: string
    service: string
    recipients: {
        to: string,
        cc?: string[]
    }
    from?: string
    subject?: string
    meta?: {
        locale?: string,
        extension?: TemplateExtension,
        in_app_id?: string
    }
    params?: { [key: string]: any }
    log_uuid?: string

    constructor(
        type: string,
        service: string,
        from: string | undefined,
        recipients: {
            to: string;
            cc?: string[]
        },
        subject: string | undefined,
        params: { [p: string]: any } | undefined,
        meta: {
            locale?: string;
            extension?: TemplateExtension
            in_app_id?: string
        } | undefined,
        log_uuid?: string,
    ) {
        this.type = type
        this.service = service
        this.from = from
        this.recipients = recipients
        this.subject = subject
        this.params = params
        this.meta = meta
        this.log_uuid = log_uuid
    }

    /**
     * Builds the email from a message consumed from the email queue
     */
    public static initFromMessageOrFail(data: ConsumeMessage) {
        const m = emailMessageSchema.parse(JSON.parse(data.content.toString()))

        return new EmailData(m.type, m.service, m.from, m.recipients, m.subject, m.params, m.meta, m.log_uuid)
    }
}
