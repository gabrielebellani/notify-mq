import * as fs from "node:fs"

export async function loadTemplate(path: string, locale: string | null): Promise<string> {
    if (locale) {
        path = path.concat('.').concat(locale)
        await assertTemplateExistsOrFail(path).catch(async () => {
            //removes the locale and fallbacks to the base path
            path = path.substring(0, path.lastIndexOf('.'.concat(locale)))
        })
    }

    await assertTemplateExistsOrFail(path)
    await assertFileSizeIsBelowMaxAndNotEmpty(path)

    return fs.readFileSync(path.concat('.hbs')).toString()
}

async function assertTemplateExistsOrFail(path: string) {
    try {
        await fs.promises.access(path.concat('.hbs'));
    } catch {
        throw new Error(`Template not found at ${path}`)
    }
}

async function assertFileSizeIsBelowMaxAndNotEmpty(path: string) {
    const FILE_SIZE_MB = 3
    let sizeMB = 0
    try {
        const stats = await fs.promises.stat(path.concat('.hbs'));
        sizeMB = stats.size / (1024 * 1024) //from bytes to MB
        if (sizeMB === 0 || sizeMB > FILE_SIZE_MB) {
            throw new Error();
        }
    } catch {
        throw new Error(`File size exceeds the limit (is: ${sizeMB}MB)`)
    }
}