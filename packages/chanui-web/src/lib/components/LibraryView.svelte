<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';
  import { LayoutGrid, List, Search } from '@lucide/svelte';
  import { t } from '../i18n';
  import { sortRows } from '../data';
  import { normalize } from '../text';
  import Button from './Button.svelte';
  import FilterChips from './FilterChips.svelte';
  import Select from './Select.svelte';
  import TextField from './TextField.svelte';
  import VirtualList from './VirtualList.svelte';

  type Props = {
    /** Accessible name of the results. */
    label: string;
    items: T[];
    key: (item: T) => string | number;
    /** Text the search looks at. */
    text: (item: T) => string;
    sorts: { value: string; label: string; by: (item: T) => unknown; descending?: boolean }[];
    /** An item stays when it matches at least one of the chosen filters. */
    filters?: { value: string; label: string; match: (item: T) => boolean }[];
    card: Snippet<[T]>;
    cardHeight: (width: number) => number;
    minColumn?: number;
    /** Without it, there is only the grid. */
    row?: Snippet<[T]>;
    rowHeight?: number;
    height?: string;
    query?: string;
    sort?: string;
    chosen?: string[];
    view?: 'grid' | 'list';
  };

  let {
    label, items, key, text, sorts, filters = [], card, cardHeight, minColumn = 150, row, rowHeight = 60, height = '560px',
    query = $bindable(''), sort = $bindable(sorts[0]?.value ?? ''), chosen = $bindable([]), view = $bindable('grid'),
  }: Props = $props();

  const sorted = $derived.by(() => {
    const order = sorts.find((s) => s.value === sort);
    return order ? sortRows(items, order.by, order.descending, t('locale')) : items;
  });
  const shown = $derived.by(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    const active = filters.filter((f) => chosen.includes(f.value));
    return sorted.filter((item) => {
      if (active.length && !active.some((f) => f.match(item))) return false;
      const haystack = words.length ? normalize(text(item)) : '';
      return words.every((w) => haystack.includes(w));
    });
  });
</script>

<div class="chanui-library">
  <div class="tools">
    <div class="search"><TextField type="search" label={t('search')} icon={Search} bind:value={query} /></div>
    {#if sorts.length > 1}<div class="sort"><Select label={t('sortBy')} options={sorts} bind:value={sort} /></div>{/if}
    {#if row}
      <div class="views" role="group" aria-label={t('view')}>
        <Button variant={view === 'grid' ? 'secondary' : 'ghost'} icon={LayoutGrid} label={t('viewGrid')} aria-pressed={view === 'grid'} onclick={() => (view = 'grid')} />
        <Button variant={view === 'list' ? 'secondary' : 'ghost'} icon={List} label={t('viewList')} aria-pressed={view === 'list'} onclick={() => (view = 'list')} />
      </div>
    {/if}
  </div>
  {#if filters.length}<FilterChips label={t('filters')} options={filters} bind:selected={chosen} />{/if}
  <p class="count" role="status">{shown.length ? t('resultCount', { n: shown.length.toLocaleString(t('locale')) }) : t('noResults')}</p>
  {#if shown.length}
    <!-- Starts again from the top when the results change. -->
    {#key `${view} ${query} ${sort} ${chosen}`}
      {#if view === 'list' && row}
        <VirtualList {label} items={shown} {key} itemHeight={rowHeight} {height} item={row} />
      {:else}
        <VirtualList {label} items={shown} {key} {minColumn} gap={16} itemHeight={cardHeight} {height} item={card} />
      {/if}
    {/key}
  {/if}
</div>

<style>
  .chanui-library {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-16);
    min-width: 0;
  }
  .tools {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--chanui-space-12);
  }
  .search {
    flex: 1 1 240px;
  }
  .sort {
    flex: 0 1 200px;
  }
  .views {
    display: flex;
    gap: 4px;
  }
  .count {
    margin: 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
</style>
