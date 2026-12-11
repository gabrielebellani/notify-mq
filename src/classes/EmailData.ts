import type {TemplateExtension} from "@/templating/loader";

export class EmailData {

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
        in_app_id?: string | undefined
    }
    params?: { [key: string]: any }

    constructor(
        type: string,
        service: string,
        from: string | undefined,
        recipients: {
            to: string;
            cc?: string[]
        },
        subject: string,
        params: { [p: string]: any } | undefined,
        meta: {
            locale: string | undefined;
            extension: TemplateExtension | undefined
            in_app_id: string | undefined
        } | undefined,
    ) {
        this.type = type
        this.service = service
        this.from = from
        this.recipients = recipients
        this.subject = subject
        this.params = params
        this.meta = meta
    }
}
