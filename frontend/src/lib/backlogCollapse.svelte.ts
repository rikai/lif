/**
 * Which Backlog parents are collapsed. Parents start expanded; the IDs of
 * collapsed ones persist in localStorage under `lif-backlog-collapsed`.
 */

import { SvelteSet } from 'svelte/reactivity';
import { BACKLOG_COLLAPSED_KEY as STORAGE_KEY } from '#lib/collapse.js';

class BacklogCollapseState {
  private collapsed = new SvelteSet<string>();

  /** Seed from the value +layout.ts read from localStorage. */
  init(ids: string[]) {
    this.collapsed.clear();
    for (const id of ids) this.collapsed.add(id);
  }

  isCollapsed(id: string): boolean {
    return this.collapsed.has(id);
  }

  toggle(id: string) {
    if (this.collapsed.has(id)) {
      this.collapsed.delete(id);
    } else {
      this.collapsed.add(id);
    }
    this.persist();
  }

  /** Collapse or expand all given IDs at once. */
  setAll(ids: string[], collapsed: boolean) {
    const changed = ids.filter((id) => this.collapsed.has(id) !== collapsed);
    if (changed.length === 0) return;
    for (const id of changed) {
      if (collapsed) this.collapsed.add(id);
      else this.collapsed.delete(id);
    }
    this.persist();
  }

  private persist() {
    if (this.collapsed.size > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.collapsed]));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
}

export const backlogCollapse = new BacklogCollapseState();
