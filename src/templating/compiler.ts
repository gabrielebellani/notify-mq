import Handlebars from "handlebars";
import {loadTemplate, type TemplateExtension} from "@/templating/loader";

export async function render(type: string, bag: object, locale?: string | null, ext?: TemplateExtension) {
    return fill(await loadTemplate(type, locale, ext), bag)
}

export function fill(template: string, bag: object) {
    return Handlebars.compile(template)(bag)
}
