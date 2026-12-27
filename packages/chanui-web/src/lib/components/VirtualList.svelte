<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';
  import { visibleRows } from '../media';

  type Props = {
    items: T[];
    /** Accessible name. */
    label: string;
    key: (item: T) => string | number;
    item: Snippet<[T, number]>;
    /** Height of one item in px. For a grid whose items follow the column width, a function of that width. */
    itemHeight: number | ((width: number) => number);
    /** Smallest column width in px: turns the list into a grid that fills the width. */
    minColumn?: number;
    gap?: number;
    /** Height of the scrolling area (CSS value). */
    height?: string;
    /** Called when the end gets close, to load more. */
    onend?: () => void;
  };

  let { items, label, key, item, itemHeight, minColumn, gap = 0, height = '480px', onend }: Props = $props();
  const PADDING = 6;
  let scroller: HTMLElement;
  let scrollTop = $state(0);
  let viewport = $state(0);
  let outer = $state(0);
  // The padding leaves room for focus rings.
  const width = $derived(Math.max(0, outer - 2 * PADDING));
  const columns = $derived(minColumn ? Math.max(1, Math.floor((width + gap) / (minColumn + gap))) : 1);
  const size = $derived(typeof itemHeight === 'number' ? itemHeight : itemHeight((width - gap * (columns - 1)) / columns));
  const rows = $derived(Math.ceil(items.length / columns));
  const range = $derived(visibleRows(scrollTop, viewport, size + gap, rows));
  /** Item holding the focus: kept in the page when it scrolls away, so the focus is not lost. */
  let focused = $state(-1);
  const shown = $derived.by(() => {
    const [first, end] = [range[0] * columns, Math.min(items.length, range[1] * columns)];
    const list = Array.from({ length: Math.max(0, end - first) }, (_, i) => first + i);
    if (focused >= 0 && focused < items.length && (focused < first || focused >= end)) list.push(focused);
    return list.sort((a, b) => a - b);
  });

  let askedFor = -1;
  $effect(() => {
    if (!width || range[1] < rows || askedFor === items.length) return;
    askedFor = items.length;
    onend?.();
  });

  /** Scrolls to an item. */
  export function scrollToIndex(index: number) {
    scroller.scrollTop = Math.floor(index / columns) * (size + gap);
  }

  function indexOf(target: EventTarget | null) {
    return Number((target as HTMLElement).closest<HTMLElement>('[data-index]')?.dataset.index ?? -1);
  }
</script>

<!-- Focusable on its own only when nothing inside is: the browser handles it for scroll areas. -->
<div bind:this={scroller} class="chanui-virtual" style:height bind:clientHeight={viewport} bind:clientWidth={outer}
  onscroll={() => (scrollTop = scroller.scrollTop)}
  onfocusin={(e) => (focused = indexOf(e.target))} onfocusout={() => (focused = -1)}>
  <div role="list" aria-label={label} style:height="{Math.max(0, rows * (size + gap) - gap)}px">
    {#if width}
      {#each shown as i (key(items[i]))}
        <div role="listitem" class="item" data-index={i} aria-setsize={items.length} aria-posinset={i + 1}
          style:height="{size}px" style:width="calc((100% - {gap * (columns - 1)}px) / {columns})"
          style:transform="translate(calc({i % columns} * (100% + {gap}px)), {Math.floor(i / columns) * (size + gap)}px)">
          {@render item(items[i], i)}
        </div>
      {/each}
    {/if}
  </div>
</div>

<style>
  .chanui-virtual {
    box-sizing: border-box;
    padding: 6px;
    overflow-y: auto;
    overflow-x: hidden;
    border-radius: var(--chanui-radius-card);
  }
  .chanui-virtual:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  [role='list'] {
    position: relative;
  }
  .item {
    position: absolute;
    top: 0;
    left: 0;
  }
</style>
