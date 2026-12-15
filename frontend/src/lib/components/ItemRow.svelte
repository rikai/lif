<script lang="ts">
  import type { Item } from '#lib/items.svelte.js';
  import { itemsStore } from '#lib/items.svelte.js';
  import { backlogDrag } from '#lib/backlogDrag.svelte.js';
  import { backlogCollapse } from '#lib/backlogCollapse.svelte.js';
  import { matchesFilter } from '#lib/filter.js';
  import ItemCard from './ItemCard.svelte';
  import ItemRow from './ItemRow.svelte';

  interface Props {
    item: Item;
    /** Parent ID of this item's sibling group (null = top-level) */
    parentId?: string | null;
    index?: number;
    depth?: number;
    selectedId?: string | null;
    onSelect?: (item: Item) => void;
    filterText?: string;
    /** Status of the backlog section this item is in (for cross-section drag) */
    sectionStatus?: string;
  }

  let {
    item,
    parentId = null,
    index = 0,
    depth = 0,
    selectedId = null,
    onSelect,
    filterText = '',
    sectionStatus
  }: Props = $props();

  const children = $derived(itemsStore.children(item.id));
  const filteredChildren = $derived(
    filterText ? children.filter((child) => matchesFilter(child, filterText)) : children
  );

  // An active filter shows matching children even under a collapsed parent.
  const expanded = $derived(!!filterText || !backlogCollapse.isCollapsed(item.id));

  function toggleCollapsed(e: MouseEvent) {
    e.stopPropagation();
    backlogCollapse.toggle(item.id);
  }

  function handleClick(e: MouseEvent) {
    e.stopPropagation();
    onSelect?.(item);
  }
</script>

<div class="item-row my-1" role="listitem" data-item-id={item.id}>
  <!-- Drop indicator before this card -->
  <div
    class={[
      'mx-1 rounded-full transition-colors',
      backlogDrag.showIndicator(parentId, index, item.id, sectionStatus) ? 'h-0.5 bg-accent' : 'h-0'
    ]}
  ></div>

  <!-- Drag wrapper; the card inside it is the focusable control. -->
  <div
    class={[
      'rounded transition-all',
      backlogDrag.draggedItemId === item.id && 'opacity-40',
      backlogDrag.isReparentTarget(item.id) && 'ring-2 ring-accent ring-offset-1'
    ]}
    draggable="true"
    ondragstart={(e) => backlogDrag.startDrag(e, item)}
    ondragend={() => backlogDrag.endDrag()}
    ondragover={(e) => backlogDrag.hoverCard(e, parentId, index, item.id, sectionStatus)}
    onclick={handleClick}
    role="presentation"
  >
    <ItemCard
      {item}
      variant="list"
      selected={selectedId === item.id}
      onclick={() => onSelect?.(item)}
    >
      {#snippet leading()}
        {#if children.length > 0}
          <button
            class="flex shrink-0 cursor-pointer items-center gap-0.5 rounded-sm text-text-faint transition-colors hover:text-text-muted disabled:cursor-default disabled:opacity-50"
            data-testid="collapse-toggle"
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse children' : 'Expand children'}
            title={filterText ? 'Clear the filter to collapse' : undefined}
            disabled={!!filterText}
            onclick={toggleCollapsed}
            onkeydown={(e) => e.stopPropagation()}
          >
            <span class={['size-4', expanded ? 'icon-[uil--angle-down]' : 'icon-[uil--angle-right]']}
            ></span>
            {#if !expanded}
              <span class="badge-sm bg-surface-alt text-text-muted" data-testid="hidden-count">{children.length}</span>
            {/if}
          </button>
        {:else}
          <span class="size-4 shrink-0"></span>
        {/if}
      {/snippet}
    </ItemCard>
  </div>

  {#if expanded && filteredChildren.length > 0}
    <div
      class="ml-6"
      ondragover={(e) => backlogDrag.hoverList(e, item.id, filteredChildren.length)}
      ondragleave={(e) => backlogDrag.leaveList(e, e.currentTarget, item.id)}
      ondrop={(e) => backlogDrag.drop(e, item.id, filteredChildren)}
      role="list"
    >
      {#each filteredChildren as child, i (child.id)}
        <ItemRow
          item={child}
          parentId={item.id}
          index={i}
          depth={depth + 1}
          {selectedId}
          {onSelect}
          {filterText}
          {sectionStatus}
        />
      {/each}

      <!-- Drop indicator at end of children -->
      <div
        class={[
          'mx-1 rounded-full transition-colors',
          backlogDrag.showEndIndicator(item.id, filteredChildren.length)
            ? 'h-0.5 bg-accent'
            : 'h-0'
        ]}
      ></div>
    </div>
  {/if}
</div>
