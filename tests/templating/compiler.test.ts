import assert from "node:assert";
import * as fs from "node:fs"
import {ChannelEnum} from "@/enums/ChannelEnum";
import {describe, it} from "node:test";
import {render} from "@/templating/compiler";

describe('render', () => {
    it('should load the template by type and locale and fill it', async () => {
        fs.mkdirSync('./private/test-render', {recursive: true})
        fs.writeFileSync('./private/test-render/welcome.it.txt', 'Ciao {{ name }}!')

        try {
            assert.equal((await render('test-render.welcome', 'svc', ChannelEnum.EMAIL, {name: 'Mario'}, 'it', 'txt')).html(), 'Ciao Mario!')
        } finally {
            fs.rmSync('./private/test-render', {recursive: true})
        }
    })
});
