import assert from "node:assert";
import * as fs from "node:fs"
import {describe, it} from "node:test";
import {fill, render} from "@/templating/compiler";

describe('fill', () => {
    it('should return handlebars template compiled, without placeholders', () => {
        assert.equal(fill('Hello {{ world }}!', {world: 'World'}), "Hello World!")
    })

    it('should escape html in values', () => {
        assert.equal(fill('{{ v }}', {v: '<b>'}), '&lt;b&gt;')
    })
});

describe('render', () => {
    it('should load the template by type and locale and fill it', async () => {
        fs.mkdirSync('./private/test-render', {recursive: true})
        fs.writeFileSync('./private/test-render/welcome.it.txt', 'Ciao {{ name }}!')

        try {
            assert.equal(await render('test-render.welcome', {name: 'Mario'}, 'it', 'txt'), 'Ciao Mario!')
        } finally {
            fs.rmSync('./private/test-render', {recursive: true})
        }
    })
});
