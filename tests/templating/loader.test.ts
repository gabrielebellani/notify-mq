import assert from "node:assert";
import * as fs from "node:fs"
import {describe, it} from "node:test";
import {loadTemplate} from "@/templating/loader";

describe('loadTemplate', () => {
    it('should fail if the template is not found', async () => {
        await assert.rejects(loadTemplate('./private/doesntexist', null))
    })

    it('should return the template content', async () => {
        /* mock */
        const actualContent = 'Hello {{ world }}!'
        fs.writeFileSync("./private/test.hbs", actualContent)

        await loadTemplate('./private/test', null)

        /* de-mock */
        fs.rmSync("./private/test.hbs")
    })

    it('should fail if the localized template is not found and the base one does not exist ', async () => {
        await assert.rejects(loadTemplate('./private/test', 'fr'))
    })

    it('should return the localized template if it is found ', async () => {
        /* mock */
        const actualContent = 'Hola {{ world }}!'
        fs.writeFileSync("./private/test.es.hbs", actualContent)

        const content = await loadTemplate('./private/test', 'es')
        assert.equal(actualContent, content)

        /* de-mock */
        fs.rmSync("./private/test.es.hbs")
    })

    it('should return the base template if the localized one does not exist ', async () => {
        /* mock */
        const actualContent = 'Hello {{ world }}!'
        fs.writeFileSync("./private/test.hbs", actualContent)

        const content = await loadTemplate('./private/test', 'es')
        assert.equal(actualContent, content)

        /* de-mock */
        fs.rmSync("./private/test.hbs")
    })
});