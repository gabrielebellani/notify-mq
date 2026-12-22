import Handlebars from 'handlebars';
import { linkSchema } from '@/classes/schemas';
import type { ChannelEnum } from '@/enums/ChannelEnum';
import { extractParts } from '@/templating/extractors';
import type { TemplateExtension } from '@/templating/loader';

export class Template {
  private type: string;
  private locale?: string | null;
  private extension: TemplateExtension;
  private path: string;
  private bag?: any;
  private channel: ChannelEnum;
  private service: string;

  private _template: string | undefined;
  private _compiled: string = '';
  private _subject: string | undefined;
  private _links: Record<string, string> = {};

  constructor(
    type: string,
    service: string,
    locale: string | null | undefined,
    channel: ChannelEnum,
    extension: TemplateExtension,
    path: string,
    content: string,
  ) {
    this.type = type;
    this.locale = locale;
    this.service = service;
    this.channel = channel;
    this.extension = extension;
    this.path = path;
    this._template = content;
  }

  public render(bag?: any): this {
    this.bag = bag;
    const { subject, body, links } = extractParts(
      Handlebars.compile(this._template)(this.bag),
      this.extension,
    );
    this._subject = subject;
    this._compiled = body;
    // links can contain rendered params: unsafe ones are dropped
    this._links = Object.fromEntries(
      Object.entries(links).filter(([, link]) => linkSchema.safeParse(link).success),
    );
    return this;
  }

  public getEmailSubject() {
    return this._subject ?? `New notification from ${this.service}`;
  }

  // Default links for this notification type, keyed by target (browser, app, ...)
  public getLinks() {
    return this._links;
  }

  public html() {
    return this._compiled;
  }
}
