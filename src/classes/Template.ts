import {TemplateExtension} from "@/templating/loader";
import Handlebars from "handlebars";
import {ChannelEnum} from "@/enums/ChannelEnum";
import {extractParts} from "@/templating/extractors";

export class Template{
    private type: string
    private locale?: string|null
    private extension: TemplateExtension
    private path: string
    private bag?: any
    private channel: ChannelEnum
    private service: string

    private _template: string|undefined
    private _compiled: string = ''
    private _subject: string|undefined

    constructor(type: string, service: string, locale: string | null | undefined, channel: ChannelEnum, extension: TemplateExtension, path: string, content: string) {
        this.type = type;
        this.locale = locale;
        this.service = service;
        this.channel = channel
        this.extension = extension;
        this.path = path;
        this._template = content
    }

    public render(bag?: any): this{
        this.bag = bag
        const {subject, body} = extractParts(Handlebars.compile(this._template)(this.bag), this.extension)
        this._subject = subject
        this._compiled = body
        return this
    }

    public getEmailSubject(){
        return this._subject ?? `New notification from ${this.service}`
    }

    public html(){
        return this._compiled
    }
}
