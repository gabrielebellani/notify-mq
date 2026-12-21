import fs from "node:fs/promises"
import {readFileSync} from "node:fs";
import path from "node:path"
import {getConfig, getServiceConfig} from "@/utils/config";
import {Template} from "@/classes/Template";
import {ChannelEnum} from "@/enums/ChannelEnum";

export const TEMPLATE_EXTENSIONS = ['hbs', 'html', 'md', 'txt'] as const
export type TemplateExtension = typeof TEMPLATE_EXTENSIONS[number]

const MAX_SIZE_BYTES = 3 * 1024 * 1024

// `service` picks its own directory from `services.<service>.templates`, falling back to `templates.dir`
function resolveTemplatesDir(service: string): string {
    const dir = getServiceConfig(service, 'templates')
    return typeof dir === 'string' ? dir : getConfig('templates.dir', './private')
}

// `type` is dot-separated (e.g. "auth.welcome" -> <templates dir>/auth/welcome.[locale].<ext>)
export async function loadTemplate(type: string, service: string, channel: ChannelEnum, locale?: string | null, ext: TemplateExtension = 'hbs'): Promise<Template> {
    if (!/^[\w-]+(\.[\w-]+)*$/.test(type)) throw new Error(`Invalid template type "${type}"`)
    if (!/^[\w-]+$/.test(service)) throw new Error(`Invalid template service "${service}"`)

    return loadTemplateFile(type, service, path.join(resolveTemplatesDir(service), ...type.split('.')), channel, locale, ext)
}

// Looks for <base>.<locale>.<ext> first, then falls back to <base>.<ext> if locale is missing
export async function loadTemplateFile(type: string, service: string, base: string, channel: ChannelEnum, locale?: string | null, ext: TemplateExtension = 'hbs'): Promise<Template> {
    if (locale && !/^[\w-]+$/.test(locale)) locale = null

    const candidates = locale ? [`${base}.${locale}.${ext}`, `${base}.${locale}.${channel}.${ext}`] : []
    candidates.push(`${base}.${channel}.${ext}`, `${base}.${ext}`)

    for (const file of candidates) {
        const stats = await fs.stat(file).catch(() => null)
        if (!stats?.isFile()) continue

        if (stats.size === 0 || stats.size > MAX_SIZE_BYTES) {
            throw new Error(`Template ${file} must be between 1 byte and 3MB (is: ${stats.size} bytes)`)
        }

        return new Template(
            type,
            service,
            locale,
            channel,
            ext,
            file,
            readFileSync(file, 'utf8')
        )
    }

    throw new Error(`Template not found at ${candidates.join(' or ')}`)
}
