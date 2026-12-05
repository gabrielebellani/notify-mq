import type {TemplateExtension} from "@/templating/loader";

export class EmailData {

    recipients: {
        to: string,
        cc?: string[]
    }

    from: string | undefined

    type: string

    subject: string

    meta: {
        locale: string | undefined,
        extension: TemplateExtension | undefined
    } | undefined

    params: { [key: string]: any } | undefined


    constructor(
        type: string,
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
        } | undefined,
    ) {
        this.type = type;
        this.from = from;
        this.recipients = recipients;
        this.subject = subject;
        this.params = params;
        this.meta = meta;
    }
}
