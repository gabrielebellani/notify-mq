import {ChannelEnum} from "@/enums/ChannelEnum";
import {z} from "zod"
import {TEMPLATE_EXTENSIONS, type TemplateExtension} from "@/templating/loader";
import {EmailData, emailSchema, isAllowedSender} from "@/classes/EmailData";
import {DEFAULT_SERVICE, type Links, linksSchema, serviceSchema} from "@/classes/schemas";

const notificationSchema = z.object({
    type: z.string().trim().min(1, "Field required"),
    service: serviceSchema.default(DEFAULT_SERVICE),
    target_id: z.string().trim().min(1, "Field required"),
    channels: z.array(z.enum(ChannelEnum), {error: "Invalid channel"}).nonempty(),
    uuid: z.uuidv7().optional().nullable(),
    payload: z.record(z.string(), z.unknown()).optional().nullable(),
    links: linksSchema.optional().nullable(),
    locale: z.string().optional().nullable(),
    email: emailSchema.optional().nullable(),
    push: z.record(z.string(), z.unknown()).optional().nullable(),
}).refine(n => !n.channels.includes(ChannelEnum.EMAIL) || n.email, {
    path: ['email'],
    error: "Required by the email channel",
}).refine(n => !n.email?.from || isAllowedSender(n.service, n.email.from), {
    path: ['email', 'from'],
    error: "Sender not allowed for this service",
})

export class Notification {
    type: string
    target_id: string
    channels: ChannelEnum[]
    uuid: string
    service: string
    payload: any
    links?: Links
    locale?: string
    email?: {
        recipients: {
            to: string,
            cc?: string[]
        }
        subject?: string,
        from?: string,
        meta?: {
            extension?: TemplateExtension
        }
    }
    push?: any

    constructor(type: string, service: string, target_id: string, channels: ChannelEnum[], uuid: string, payload: any, locale: string | undefined, email: any, push: any, links?: Links) {
        this.type = type;
        this.service = service;
        this.target_id = target_id;
        this.channels = channels;
        this.uuid = uuid;
        this.payload = payload;
        this.locale = locale;
        this.email = email;
        this.push = push;
        this.links = links;
    }

    /**
     * @param data notification from the event body
     * @param service service sent along the message (AMQP header); the body field always wins over it
     */
    public static initFromEventOrFail(data: any, service?: string) {
        const n = notificationSchema.parse({...data, service: data?.service ?? service})

        return new Notification(
            n.type,
            n.service,
            n.target_id,
            n.channels,
            n.uuid as string,
            n.payload,
            n.locale ?? undefined,
            n.email ?? undefined,
            n.push ?? undefined,
            n.links ?? undefined,
        )
    }

    public toEmailData(): EmailData | null {
        if (!this.email?.recipients.to) {
            return null
        }

        return new EmailData(
            this.type,
            this.service,
            this.email.from,
            this.email.recipients,
            this.email.subject,
            this.payload ?? undefined,
            {
                locale: this.locale,
                extension: this.email.meta?.extension,
                in_app_id: this.uuid || undefined,
            },
        )
    }

}
