import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { filterByStatus, paginate } from '../src/lib/listView.js';

describe('filterByStatus', () => {
  const list = [{ status: 'submitted' }, { status: 'requires_review' }, { status: 'submitted' }];
  it('keeps everything for an empty status', () => {
    assert.equal(filterByStatus(list, '').length, 3);
  });
  it('keeps only the matching status', () => {
    assert.equal(filterByStatus(list, 'submitted').length, 2);
    assert.equal(filterByStatus(list, 'cleared').length, 0);
  });
  it('handles missing input', () => {
    assert.deepEqual(filterByStatus(undefined, 'submitted'), []);
  });
});

describe('paginate', () => {
  const list = Array.from({ length: 25 }, (_, i) => i);
  it('returns the right slice and totals', () => {
    const p = paginate(list, 2, 10);
    assert.deepEqual(p.items, [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
    assert.equal(p.totalPages, 3);
    assert.equal(p.total, 25);
  });
  it('clamps a page that does not exist', () => {
    assert.equal(paginate(list, 99, 10).page, 3);
    assert.equal(paginate(list, 0, 10).page, 1);
    assert.equal(paginate(list, 'x', 10).page, 1);
  });
  it('gives one empty page for an empty list', () => {
    const p = paginate([], 1, 10);
    assert.deepEqual(p, { items: [], page: 1, totalPages: 1, total: 0 });
  });
});
