import { describe, expect, it } from 'vitest';
import type { Item } from '#lib/items.svelte.js';
import {
  emptyFacets,
  facetsActive,
  matchesFacets,
  matchesFilter,
  readFacetParams,
  visibleItemIds,
  writeFacetParams
} from '#lib/filter.js';

function item(id: string, title: string, parentId?: string, fields: Partial<Item> = {}): Item {
  return {
    id,
    title,
    type: 'task',
    status: 'todo',
    priority: '',
    tags: [],
    parentId: parentId ?? null,
    ...fields
  } as unknown as Item;
}

const epic = item('e1', 'Web parity');
const feature = item('f1', 'Search and views', 'e1');
const task = item('t1', 'Facet filter bar', 'f1');
const all = [epic, feature, task];
const byText = (text: string) => (b: Item) => matchesFilter(b, text);

describe('visibleItemIds', () => {
  it('keeps the match and every ancestor', () => {
    expect(visibleItemIds(all, byText('facet'))).toEqual(new Set(['t1', 'f1', 'e1']));
  });

  it('does not add descendants of a match', () => {
    expect(visibleItemIds(all, byText('parity'))).toEqual(new Set(['e1']));
  });

  it('has no depth limit', () => {
    const chain = [item('n0', 'Root')];
    for (let i = 1; i <= 10; i++) {
      chain.push(item(`n${i}`, i === 10 ? 'Deep match' : `Level ${i}`, `n${i - 1}`));
    }
    const visible = visibleItemIds(chain, byText('deep match'));
    expect(visible.size).toBe(11);
    expect(visible.has('n0')).toBe(true);
  });

  it('is empty when nothing matches', () => {
    expect(visibleItemIds(all, byText('nothing here')).size).toBe(0);
  });

  it('stops on a parent cycle', () => {
    const a = item('a', 'A match', 'b');
    const b = item('b', 'B', 'a');
    expect(visibleItemIds([a, b], byText('match'))).toEqual(new Set(['a', 'b']));
  });
});

describe('matchesFacets', () => {
  const bug = item('b1', 'Crash', undefined, {
    type: 'bug',
    priority: 'high',
    tags: ['web', 'cli']
  });

  it('matches everything with no facets selected', () => {
    expect(matchesFacets(bug, emptyFacets())).toBe(true);
    expect(facetsActive(emptyFacets())).toBe(false);
  });

  it('matches any selected value within a facet', () => {
    expect(matchesFacets(bug, { ...emptyFacets(), type: ['task', 'bug'] })).toBe(true);
    expect(matchesFacets(bug, { ...emptyFacets(), type: ['task'] })).toBe(false);
  });

  it('requires every facet to match', () => {
    const facets = { ...emptyFacets(), type: ['bug'], priority: ['low'] };
    expect(facetsActive(facets)).toBe(true);
    expect(matchesFacets(bug, facets)).toBe(false);
  });

  it('matches any selected tag', () => {
    expect(matchesFacets(bug, { ...emptyFacets(), tag: ['cli', 'docs'] })).toBe(true);
    expect(matchesFacets(bug, { ...emptyFacets(), tag: ['docs'] })).toBe(false);
  });

  it('treats an empty priority as normal', () => {
    expect(matchesFacets(task, { ...emptyFacets(), priority: ['normal'] })).toBe(true);
  });
});

describe('facet URL params', () => {
  it('round-trips facets and Archive', () => {
    const params = new URLSearchParams('item=x1');
    const facets = { ...emptyFacets(), type: ['bug', 'task'], tag: ['web'] };
    writeFacetParams(params, facets, true);
    expect(params.toString()).toBe('item=x1&type=bug&type=task&tag=web&archive=1');
    expect(readFacetParams(params)).toEqual({ facets, showArchived: true });
  });

  it('removes cleared facets and Archive', () => {
    const params = new URLSearchParams('type=bug&archive=1&item=x1');
    writeFacetParams(params, emptyFacets(), false);
    expect(params.toString()).toBe('item=x1');
  });

  it('reads defaults from an empty query', () => {
    expect(readFacetParams(new URLSearchParams())).toEqual({
      facets: emptyFacets(),
      showArchived: false
    });
  });
});
