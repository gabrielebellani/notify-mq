import {parseHTML} from "linkedom";
import type {TemplateExtension} from "@/templating/loader";

// Default links of the notification type, keyed by target (url_browser -> browser, url_app -> app, ...)
export type ExtractedParts = { subject?: string, body: string, links: Record<string, string> }

type Extractor = (compiled: string) => ExtractedParts

// "[url_<target>]: <link>" lines: a reference definition in markdown (invisible once rendered), plain metadata in txt
const LINK_LINE = /^\[url_([A-Za-z][\w-]*)]:[ \t]*(\S+)[ \t]*(\r?\n|$)/gm

function linksFromLines(compiled: string): Record<string, string> {
    return Object.fromEntries([...compiled.matchAll(LINK_LINE)].map(m => [m[1], m[2]]))
}

// Subject lives in the element with id="subject": it is read, then removed from the body
// Links live in elements with id="url_<target>" (href, or text content): they stay in the body
const fromHtml: Extractor = (compiled) => {
    const {document} = parseHTML(compiled)
    const el = document.querySelector('#subject')
    const subject = el?.textContent?.trim() || undefined
    el?.remove()

    const links: Record<string, string> = {}
    for (const link of document.querySelectorAll('[id^="url_"]')) {
        const value = (link.getAttribute('href') ?? link.textContent ?? '').trim()
        if (value) links[link.id.slice(4)] = value
    }
    return {subject, body: document.toString(), links}
}

// Subject is the first "# Heading" line
const fromMarkdown: Extractor = (compiled) => {
    const links = linksFromLines(compiled)
    const match = compiled.match(/^#[ \t]+(.+)\r?\n?/m)
    if (!match) return {body: compiled, links}
    return {subject: match[1].trim(), body: compiled.replace(match[0], '').trimStart(), links}
}

// Subject is a leading "[subject]: ..." line
// Link lines are removed from the body
const fromText: Extractor = (compiled) => {
    const links = linksFromLines(compiled)
    compiled = compiled.replace(LINK_LINE, '')
    const match = compiled.match(/^\[Subject]:[ \t]*(.+)\r?\n?/i)
    if (!match) return {body: compiled, links}
    return {subject: match[1].trim(), body: compiled.slice(match[0].length).trimStart(), links}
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
