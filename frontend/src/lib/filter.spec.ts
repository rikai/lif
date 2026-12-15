import { describe, expect, it } from 'vitest';
import type { Item } from '#lib/items.svelte.js';
import { subtreeMatchesFilter } from '#lib/filter.js';

function item(id: string, title: string, parentId?: string): Item {
  return { id, title, type: 'task', status: 'todo', tags: [], parentId } as unknown as Item;
}

const epic = item('e1', 'Web parity');
const feature = item('f1', 'Search and views', 'e1');
const task = item('t1', 'Facet filter bar', 'f1');
const all = [epic, feature, task];
const childrenOf = (id: string) => all.filter((b) => b.parentId === id);

describe('subtreeMatchesFilter', () => {
  it('matches the item itself', () => {
    expect(subtreeMatchesFilter(epic, 'parity', childrenOf)).toBe(true);
  });

  it('matches a descendant two levels down', () => {
    expect(subtreeMatchesFilter(epic, 'facet', childrenOf)).toBe(true);
    expect(subtreeMatchesFilter(feature, 'facet', childrenOf)).toBe(true);
  });

  it('has no depth limit', () => {
    const chain = [item('n0', 'Root')];
    for (let i = 1; i <= 10; i++) chain.push(item(`n${i}`, i === 10 ? 'Deep match' : `Level ${i}`, `n${i - 1}`));
    const deepChildren = (id: string) => chain.filter((b) => b.parentId === id);
    expect(subtreeMatchesFilter(chain[0], 'deep match', deepChildren)).toBe(true);
  });

  it('is false when nothing in the subtree matches', () => {
    expect(subtreeMatchesFilter(epic, 'nothing here', childrenOf)).toBe(false);
  });

  it('matches everything for empty text', () => {
    expect(subtreeMatchesFilter(task, '', childrenOf)).toBe(true);
  });

  it('stops on a parent cycle', () => {
    const a = item('a', 'A', 'b');
    const b = item('b', 'B', 'a');
    const cyclic = (id: string) => [a, b].filter((x) => x.parentId === id);
    expect(subtreeMatchesFilter(a, 'zzz', cyclic)).toBe(false);
  });
});
