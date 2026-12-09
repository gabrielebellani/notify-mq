import {describe, it, before} from "node:test";
import {getConfig} from "@/utils/config";
import assert from "node:assert";

describe('loadConfigurationFile', () => {
    it('should load the default')
});

describe('getConfig', () => {
    before(() => global.config = {lorem: {ipsum: {dolor: 'sit'}}, "m2m-tokens": []} as any)

    it('should return undefined if the config is not found at the given key', () => {
        assert.equal(getConfig('lorem.ipsum.sit'), undefined);
        assert.equal(getConfig('missing.nested.key'), undefined);
    })
    it('should return the fallback value if the config is not found at the given key', () => {
        assert.equal(getConfig('lorem.ipsum.sit', 899), 899);
        assert.equal(getConfig('lorem.ipsum.sit', () => 900), 900);
    })
    it('should return the value if the config is found at the given key', () => {
        assert.equal(getConfig('lorem.ipsum.dolor', 'not_found'), 'sit');
    })
    it('should map dashes to underscores in the key', () => {
        assert.deepStrictEqual(getConfig('m2m-tokens'), []);
    })
});
