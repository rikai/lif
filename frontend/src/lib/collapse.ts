/**
 * Pure helpers for the Backlog's collapsed-parent state (see backlogCollapse.svelte.ts).
 */

/** localStorage key holding the JSON list of collapsed Backlog parent IDs. */
export const BACKLOG_COLLAPSED_KEY = 'lif-backlog-collapsed';

/** Parse the stored list of collapsed item IDs; anything malformed yields an empty list. */
export function parseCollapsed(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** IDs of all ancestors of `id`, nearest first. Stops on a missing parent or a cycle. */
export function ancestorIds(id: string, parentOf: (id: string) => string | null | undefined): string[] {
  const result: string[] = [];
  const seen = new Set([id]);
  let current = parentOf(id);
  while (current && !seen.has(current)) {
    result.push(current);
    seen.add(current);
    current = parentOf(current);
  }
  return result;
}

/** IDs in the subtrees of `rootIds` (roots included) that have at least one child. */
export function parentIdsInSubtrees(rootIds: string[], childrenOf: (id: string) => string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  const stack = [...rootIds];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const children = childrenOf(id);
    if (children.length > 0) {
      result.push(id);
      stack.push(...children);
    }
  }
  return result;
}
