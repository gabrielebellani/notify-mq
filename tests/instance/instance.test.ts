import {describe, it, before} from "node:test";
import {getConfig, loadConfigurationFile} from "@/utils/config";
import assert from "node:assert";

describe('loadConfigurationFile', () => {
    it('should load the default')
});

describe('getConfig', () => {
    before(loadConfigurationFile)
    it('should return undefined if the config is not found at the given key', () => {
        assert.equal(getConfig('lorem.ipsum.sit'), undefined);
    })
    it('should return the fallback value if the config is not found at the given key', () => {
        assert.equal(getConfig('lorem.ipsum.sit', 899), 899);
    })
    it('should return the value if the config is found at the given key', () => {
        const actual = getConfig('lorem.ipsum.dolor', 'not_found')
        assert.notEqual(actual, undefined)
        assert.notEqual(actual, 'not_found')
        assert.equal(actual, 'sit');
    })
});