<script lang="ts">
  import { configStore } from '#lib/config.svelte.js';
  import { itemsStore } from '#lib/items.svelte.js';
  import { ui } from '#lib/uiState.svelte.js';
  import { facetsActive, type FacetName } from '#lib/filter.js';

  /** Archive only applies to the Backlog; the Board always shows its Completed column. */
  let { showArchive = true }: { showArchive?: boolean } = $props();

  const tagsInUse = $derived([...new Set(itemsStore.all.flatMap((b) => b.tags))].sort());

  const facetMenus = $derived<{ name: FacetName; label: string; values: string[] }[]>([
    { name: 'type', label: 'Type', values: configStore.types.map((t) => t.name) },
    { name: 'status', label: 'Status', values: configStore.statuses.map((s) => s.name) },
    { name: 'priority', label: 'Priority', values: configStore.priorities.map((p) => p.name) },
    { name: 'tag', label: 'Tags', values: tagsInUse }
  ]);

  let openMenu = $state<FacetName | null>(null);
  let barEl = $state<HTMLDivElement | null>(null);

  function handleWindowClick(e: MouseEvent) {
    if (openMenu && barEl && !barEl.contains(e.target as Node)) openMenu = null;
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && openMenu) {
      e.stopPropagation();
      openMenu = null;
    }
  }
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

<div class="flex items-center gap-1" bind:this={barEl} data-testid="facet-bar">
  {#each facetMenus as menu (menu.name)}
    {@const selected = ui.facets[menu.name]}
    <div class="relative">
      <button
        class={[
          'btn-toggle cursor-pointer',
          selected.length > 0 ? 'btn-toggle-active' : 'btn-toggle-inactive'
        ]}
        aria-haspopup="true"
        aria-expanded={openMenu === menu.name}
        data-testid="facet-{menu.name}"
        onclick={() => (openMenu = openMenu === menu.name ? null : menu.name)}
      >
        {menu.label}
        {#if selected.length > 0}
          <span class="font-normal">{selected.length}</span>
        {/if}
        <span class="icon-[uil--angle-down] h-4 w-4"></span>
      </button>
      {#if openMenu === menu.name}
        <div
          class="absolute top-full left-0 z-20 mt-1 max-h-80 min-w-44 overflow-auto rounded-md border border-border bg-surface p-1 shadow-lg"
          role="group"
          aria-label="{menu.label} filter"
          data-testid="facet-menu-{menu.name}"
        >
          {#each menu.values as value (value)}
            <label
              class="flex cursor-pointer items-center gap-2 rounded px-2 py-1 font-normal text-text hover:bg-surface-alt"
            >
              <input
                type="checkbox"
                class="cursor-pointer"
                checked={selected.includes(value)}
                onchange={() => ui.toggleFacet(menu.name, value)}
              />
              {value}
            </label>
          {:else}
            <p class="px-2 py-1 font-normal text-text-muted">None in use</p>
          {/each}
        </div>
      {/if}
    </div>
  {/each}

  {#if showArchive}
    <button
      class={['btn-toggle cursor-pointer', ui.showArchived ? 'btn-toggle-active' : 'btn-toggle-inactive']}
      aria-pressed={ui.showArchived}
      title={ui.showArchived ? 'Hide completed and scrapped items' : 'Show completed and scrapped items'}
      data-testid="facet-archive"
      onclick={() => ui.toggleArchived()}
    >
      <span class="icon-[uil--archive] h-4 w-4"></span>
      Archive
    </button>
  {/if}

  {#if facetsActive(ui.facets)}
    <button
      class="btn-toggle btn-toggle-inactive cursor-pointer"
      title="Clear Type, Status, Priority and Tags"
      data-testid="facet-clear"
      onclick={() => ui.clearFacets()}
    >
      Clear
    </button>
  {/if}
</div>
