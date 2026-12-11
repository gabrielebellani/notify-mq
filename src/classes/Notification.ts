import {ChannelEnum} from "@/enums/ChannelEnum";
import {z} from "zod"
import type {TemplateExtension} from "@/templating/loader";
import {EmailData} from "@/classes/EmailData";

export class Notification {
    type: string
    target_id: string
    channels: ChannelEnum[]
    uuid: string
    service: string
    payload: any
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

    constructor(type: string, service: string, target_id: string, channels: ChannelEnum[], uuid: string, payload: any, locale: string|undefined, email: any, push: any) {
        this.type = type;
        this.service = service;
        this.target_id = target_id;
        this.channels = channels;
        this.uuid = uuid;
        this.payload = payload;
        this.locale = locale;
        this.email = email;
        this.push = push;
    }

    public static initFromEventOrFail(data: any) {
        z.object({
            type: z.string().trim().min(1, "Field required"),
            target_id: z.string().trim().min(1, "Field required"),
            channels: z.array(z.string().refine(val => !!(val as ChannelEnum)), {error: "Invalid channel"}).nonempty(),
            uuid: z.uuidv7().optional().nullable(),
            payload: z.object().optional().nullable(),
            locale: z.string().optional().nullable(),
            email: z.object().optional().nullable(),
            push: z.object().optional().nullable(),
        }).parse(data)

        return new Notification(
            data.type,
            data.service,
            data.target_id,
            (data.channels as string[]).map(c => c as ChannelEnum),
            data.uuid,
            data.payload,
            data.locale,
            data.email,
            data.push,
        )
    }

    public toEmailData(): EmailData|null{
        if(!this.email?.recipients.to){
            return null
        }

        return {
            from: this.email?.from,
            type: this.type,
            service: this.service,
            subject: this.email?.subject,
            meta: {
                locale: this.locale,
                extension: this.email?.meta?.extension,
                in_app_id: this.uuid
            },
            recipients: this.email?.recipients,
            params: this.payload
        }
    }

}