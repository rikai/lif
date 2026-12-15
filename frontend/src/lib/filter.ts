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

/**
 * Returns true if the item or any of its descendants matches the filter text, so a
 * match nested at any depth keeps its ancestors visible. Stops on a cycle.
 */
export function subtreeMatchesFilter(
  item: Item,
  text: string,
  childrenOf: (id: string) => Item[]
): boolean {
  if (!text) return true;
  const seen = new Set<string>();
  const stack = [item];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (seen.has(current.id)) continue;
    seen.add(current.id);
    if (matchesFilter(current, text)) return true;
    stack.push(...childrenOf(current.id));
  }
  return false;
}
