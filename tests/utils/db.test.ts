import assert from 'node:assert';
import { describe, it } from 'node:test';
import { getOrderBy, getQuestionMarksPlaceholdersFromArrayValues } from '@/utils/db';

describe('getQuestionMarksPlaceholdersFromArrayValues', () => {
  it('should return one placeholder per value', () => {
    assert.equal(getQuestionMarksPlaceholdersFromArrayValues(['a', 'b', 'c']), '?, ?, ?');
    assert.equal(getQuestionMarksPlaceholdersFromArrayValues(['a']), '?');
  });
});

describe('getOrderBy', () => {
  const allowed = ['created_at', 'read_at', 'uuid'];

  it('should apply the direction to every column', () => {
    assert.equal(
      getOrderBy(['created_at', 'uuid'], 'desc', allowed),
      'ORDER BY created_at desc,uuid desc',
    );
  });

  it('should drop columns that are not allowed', () => {
    assert.equal(
      getOrderBy(['payload', 'uuid', '1; DROP TABLE x'], 'asc', allowed),
      'ORDER BY uuid asc',
    );
  });

  it('should use the fallback when no column is allowed', () => {
    assert.equal(
      getOrderBy(['payload'], 'desc', allowed, ['created_at', 'uuid']),
      'ORDER BY created_at desc,uuid desc',
    );
  });

  it('should fall back to uuid by default', () => {
    assert.equal(getOrderBy([], 'asc', allowed), 'ORDER BY uuid asc');
  });
});
