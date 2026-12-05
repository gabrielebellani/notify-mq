import fs from "node:fs/promises"
import path from "node:path"
import {getConfig} from "@/utils/config";

export type TemplateExtension = 'hbs' | 'html' | 'md' | 'txt'

const MAX_SIZE_BYTES = 3 * 1024 * 1024

// `type` is dot-separated (e.g. "auth.welcome" -> <templates.dir>/auth/welcome.<ext>)
export async function loadTemplate(type: string, locale?: string | null, ext: TemplateExtension = 'hbs') {
    if (!/^[\w-]+(\.[\w-]+)*$/.test(type)) throw new Error(`Invalid template type "${type}"`)

    const dir = getConfig('templates.dir', './private') as string
    return loadTemplateFile(path.join(dir, ...type.split('.')), locale, ext)
}

// Looks for <base>.<locale>.<ext> first, then falls back to <base>.<ext> if locale is missing
export async function loadTemplateFile(base: string, locale?: string | null, ext: TemplateExtension = 'hbs'): Promise<string> {
    if (locale && !/^[\w-]+$/.test(locale)) locale = null

    const candidates = locale ? [`${base}.${locale}.${ext}`, `${base}.${ext}`] : [`${base}.${ext}`]
    for (const file of candidates) {
        const stats = await fs.stat(file).catch(() => null)
        if (!stats?.isFile()) continue

        if (stats.size === 0 || stats.size > MAX_SIZE_BYTES) {
            throw new Error(`Template ${file} must be between 1 byte and 3MB (is: ${stats.size} bytes)`)
        }
        return fs.readFile(file, 'utf8')
    }

    throw new Error(`Template not found at ${candidates.join(' or ')}`)
}
