import {describe, it} from "node:test";
import assert from "node:assert";
import {getOrderBy, getQuestionMarksPlaceholdersFromArrayValues} from "@/utils/db";

describe('getQuestionMarksPlaceholdersFromArrayValues', () => {
    it('should return one placeholder per value', () => {
        assert.equal(getQuestionMarksPlaceholdersFromArrayValues(['a', 'b', 'c']), '?, ?, ?')
        assert.equal(getQuestionMarksPlaceholdersFromArrayValues(['a']), '?')
    })
});

describe('getOrderBy', () => {
    const allowed = ['created_at', 'read_at', 'id']

    it('should apply the direction to every column', () => {
        assert.equal(getOrderBy(['created_at', 'id'], 'desc', allowed), 'ORDER BY created_at desc,id desc')
    })

    it('should drop columns that are not allowed', () => {
        assert.equal(getOrderBy(['payload', 'id', '1; DROP TABLE x'], 'asc', allowed), 'ORDER BY id asc')
    })

    it('should use the fallback when no column is allowed', () => {
        assert.equal(getOrderBy(['payload'], 'desc', allowed, ['created_at', 'id']), 'ORDER BY created_at desc,id desc')
    })

    it('should fall back to id by default', () => {
        assert.equal(getOrderBy([], 'asc', allowed), 'ORDER BY id asc')
    })
});
