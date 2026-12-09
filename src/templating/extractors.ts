import {parseHTML} from "linkedom";
import type {TemplateExtension} from "@/templating/loader";

export type ExtractedParts = { subject?: string, body: string }

type Extractor = (compiled: string) => ExtractedParts

// Subject lives in the element with id="subject": it is read, then removed from the body
const fromHtml: Extractor = (compiled) => {
    const {document} = parseHTML(compiled)
    const el = document.querySelector('#subject')
    const subject = el?.textContent?.trim() || undefined
    el?.remove()
    return {subject, body: document.toString()}
}

// Subject is the first "# Heading" line
const fromMarkdown: Extractor = (compiled) => {
    const match = compiled.match(/^#[ \t]+(.+)\r?\n?/m)
    if (!match) return {body: compiled}
    return {subject: match[1].trim(), body: compiled.replace(match[0], '').trimStart()}
}

// Subject is a leading "[subject]: ..." line
const fromText: Extractor = (compiled) => {
    const match = compiled.match(/^\[Subject]:[ \t]*(.+)\r?\n?/i)
    if (!match) return {body: compiled}
    return {subject: match[1].trim(), body: compiled.slice(match[0].length).trimStart()}
}

const extractors: Record<TemplateExtension, Extractor> = {
    hbs: fromHtml,
    html: fromHtml,
    md: fromMarkdown,
    txt: fromText,
}

export function extractParts(compiled: string, ext: TemplateExtension): ExtractedParts {
    return extractors[ext](compiled)
}
