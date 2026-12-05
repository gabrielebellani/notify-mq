import assert from "node:assert";
import * as fs from "node:fs"
import {describe, it} from "node:test";
import {loadTemplate, loadTemplateFile} from "@/templating/loader";

describe('loadTemplate', () => {
    it('should fail if the template is not found', async () => {
        await assert.rejects(loadTemplateFile('./private/doesntexist', null))
    })

    it('should return the template content', async () => {
        /* mock */
        const actualContent = 'Hello {{ world }}!'
        fs.writeFileSync("./private/test.hbs", actualContent)

        await loadTemplateFile('./private/test', null)

        /* de-mock */
        fs.rmSync("./private/test.hbs")
    })

    it('should fail if the localized template is not found and the base one does not exist ', async () => {
        await assert.rejects(loadTemplateFile('./private/test', 'fr'))
    })

    it('should return the localized template if it is found ', async () => {
        /* mock */
        const actualContent = 'Hola {{ world }}!'
        fs.writeFileSync("./private/test.es.hbs", actualContent)

        const content = await loadTemplateFile('./private/test', 'es')
        assert.equal(actualContent, content)

        /* de-mock */
        fs.rmSync("./private/test.es.hbs")
    })

    it('should return the base template if the localized one does not exist ', async () => {
        /* mock */
        const actualContent = 'Hello {{ world }}!'
        fs.writeFileSync("./private/test.hbs", actualContent)

        const content = await loadTemplateFile('./private/test', 'es')
        assert.equal(actualContent, content)

        /* de-mock */
        fs.rmSync("./private/test.hbs")
    })

    it('should fail on an empty template', async () => {
        fs.writeFileSync("./private/test.hbs", '')
        try {
            await assert.rejects(loadTemplateFile('./private/test', null), /between 1 byte and 3MB/)
        } finally {
            fs.rmSync("./private/test.hbs")
        }
    })

    it('should reject a locale that could escape the templates dir', async () => {
        await assert.rejects(loadTemplateFile('./private/test', '../../etc/passwd'), /Invalid template locale/)
    })

    it('should reject a type that is not dot-separated words', async () => {
        await assert.rejects(loadTemplate('../etc/passwd', null), /Invalid template type/)
        await assert.rejects(loadTemplate('/etc/passwd', null), /Invalid template type/)
    })
});
