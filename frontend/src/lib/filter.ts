import type { Item } from '#lib/items.svelte.js';

/**
 * Returns true if the item matches the filter text.
 * Case-insensitive substring match against title, type, status, tags, and ID.
 */
export function matchesFilter(item: Item, text: string): boolean {
  if (!text) return true;
  const lower = text.toLowerCase();
  return (
    item.title.toLowerCase().includes(lower) ||
    item.type.toLowerCase().includes(lower) ||
    item.status.toLowerCase().includes(lower) ||
    item.id.toLowerCase().includes(lower) ||
    item.tags.some((tag) => tag.toLowerCase().includes(lower))
  );
}

/** Selected values per facet. An empty list puts no constraint on that facet. */
export interface Facets {
  type: string[];
  status: string[];
  priority: string[];
  tag: string[];
}

export type FacetName = keyof Facets;

export const FACET_NAMES: FacetName[] = ['type', 'status', 'priority', 'tag'];

export function emptyFacets(): Facets {
  return { type: [], status: [], priority: [], tag: [] };
}

export function facetsActive(facets: Facets): boolean {
  return FACET_NAMES.some((name) => facets[name].length > 0);
}

/**
 * Returns true if the item satisfies every facet: any selected value matches within a
 * facet, and all facets must match. An empty priority counts as "normal".
 */
export function matchesFacets(item: Item, facets: Facets): boolean {
  if (facets.type.length > 0 && !facets.type.includes(item.type)) return false;
  if (facets.status.length > 0 && !facets.status.includes(item.status)) return false;
  if (facets.priority.length > 0 && !facets.priority.includes(item.priority || 'normal')) {
    return false;
  }
  if (facets.tag.length > 0 && !item.tags.some((tag) => facets.tag.includes(tag))) return false;
  return true;
}

/** Completed and scrapped items are archived: hidden in the Backlog unless Archive is on. */
export function isArchived(item: Item): boolean {
  return item.status === 'completed' || item.status === 'scrapped';
}

/**
 * Returns the IDs of the items that match plus all their ancestors, so a match nested at
 * any depth keeps the rows above it visible. Stops on a parent cycle.
 */
export function visibleItemIds(items: Item[], matches: (item: Item) => boolean): Set<string> {
  const byId = new Map(items.map((item) => [item.id, item]));
  const visible = new Set<string>();
  for (const item of items) {
    if (!matches(item)) continue;
    let current: Item | undefined = item;
    while (current && !visible.has(current.id)) {
      visible.add(current.id);
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }
  }
  return visible;
}

/** Reads facets and the Archive toggle from URL query params (`?type=bug&tag=web&archive=1`). */
export function readFacetParams(params: URLSearchParams): { facets: Facets; showArchived: boolean } {
  const facets = emptyFacets();
  for (const name of FACET_NAMES) {
    facets[name] = [...new Set(params.getAll(name).filter(Boolean))];
  }
  return { facets, showArchived: params.get('archive') === '1' };
}

/** Writes facets and the Archive toggle into URL query params, removing unset ones. */
export function writeFacetParams(
  params: URLSearchParams,
  facets: Facets,
  showArchived: boolean
): void {
  for (const name of FACET_NAMES) {
    params.delete(name);
    for (const value of facets[name]) params.append(name, value);
  }
  if (showArchived) {
    params.set('archive', '1');
  } else {
    params.delete('archive');
  }
}
