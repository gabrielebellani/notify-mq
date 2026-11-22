import assert from "node:assert";
import * as fs from "node:fs"
import {describe, it} from "node:test";
import {fill} from "@/templating/compiler";
import {loadTemplate} from "@/templating/loader";

describe('fill', () => {
    it('should return handlebars template compiled, without placeholders', async () => {
        /* mock */
        fs.writeFileSync("./private/test.hbs", 'Hello {{ world }}!')

        const filled = fill(
            await loadTemplate('./private/test', null),
            {
                world: 'World'
            }
        )

        assert.equal(filled.toString(), "Hello World!")

        /* de-mock */
        fs.rmSync("./private/test.hbs")
    })
});