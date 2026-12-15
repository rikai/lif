import { describe, expect, it } from 'vitest';
import { ancestorIds, parentIdsInSubtrees, parseCollapsed } from './collapse';

describe('parseCollapsed', () => {
  it('reads a JSON list of IDs', () => {
    expect(parseCollapsed('["a","b"]')).toEqual(['a', 'b']);
  });

  it('drops non-string entries', () => {
    expect(parseCollapsed('["a",1,null]')).toEqual(['a']);
  });

  it('returns an empty list for missing or malformed values', () => {
    expect(parseCollapsed(null)).toEqual([]);
    expect(parseCollapsed('not json')).toEqual([]);
    expect(parseCollapsed('{"a":1}')).toEqual([]);
  });
});

describe('ancestorIds', () => {
  const parents: Record<string, string | null> = { c: 'b', b: 'a', a: null };
  const parentOf = (id: string) => parents[id];

  it('lists ancestors nearest first', () => {
    expect(ancestorIds('c', parentOf)).toEqual(['b', 'a']);
  });

  it('is empty for a top-level item', () => {
    expect(ancestorIds('a', parentOf)).toEqual([]);
  });

  it('stops on a cycle', () => {
    const cyclic: Record<string, string> = { x: 'y', y: 'x' };
    expect(ancestorIds('x', (id) => cyclic[id])).toEqual(['y']);
  });
});

describe('parentIdsInSubtrees', () => {
  const children: Record<string, string[]> = { a: ['b', 'c'], b: ['d'], c: [], d: [], e: [] };
  const childrenOf = (id: string) => children[id] ?? [];

  it('collects every item with children below the roots', () => {
    expect(parentIdsInSubtrees(['a', 'e'], childrenOf).sort()).toEqual(['a', 'b']);
  });

  it('is empty when no root has children', () => {
    expect(parentIdsInSubtrees(['e'], childrenOf)).toEqual([]);
  });
});
