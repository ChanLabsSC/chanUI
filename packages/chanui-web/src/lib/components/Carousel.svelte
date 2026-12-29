<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { t } from '../i18n';
  import Button from './Button.svelte';

  type Props = {
    title: string;
    headingLevel?: 2 | 3 | 4;
    items: T[];
    key: (item: T) => string | number;
    /** One item, usually a `MediaCard`. */
    item: Snippet<[T]>;
    itemWidth?: string;
  };

  let { title, headingLevel = 3, items, key, item, itemWidth = '170px' }: Props = $props();
  const id = $props.id();
  let row: HTMLElement;
  let atStart = $state(true);
  let atEnd = $state(true);

  function measure() {
    atStart = row.scrollLeft < 2;
    atEnd = row.scrollLeft + row.clientWidth > row.scrollWidth - 2;
  }
  $effect(() => {
    items.length;
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(row);
    return () => watch.disconnect();
  });

  function page(direction: 1 | -1) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({ left: direction * row.clientWidth * 0.85, behavior: calm ? 'instant' : 'smooth' });
  }
</script>

<section class="chanui-carousel" aria-labelledby={id} style:--item={itemWidth}>
  <div class="head">
    <svelte:element this={`h${headingLevel}`} {id}>{title}</svelte:element>
    {#if !atStart || !atEnd}
      <Button variant="ghost" icon={ChevronLeft} label="{t('previous')}: {title}" disabled={atStart} onclick={() => page(-1)} />
      <Button variant="ghost" icon={ChevronRight} label="{t('next')}: {title}" disabled={atEnd} onclick={() => page(1)} />
    {/if}
  </div>
  <ul bind:this={row} onscroll={measure}>
    {#each items as entry (key(entry))}<li>{@render item(entry)}</li>{/each}
  </ul>
</section>

<style>
  .chanui-carousel {
    min-width: 0;
  }
  .head {
    display: flex;
    align-items: center;
    min-height: var(--chanui-size-control-m);
  }
  h2, h3, h4 {
    flex: 1;
    margin: 0;
    font: var(--chanui-typography-title3);
  }
  ul {
    display: flex;
    gap: var(--chanui-space-16);
    /* Room for the focus rings and the hover lift, which scrolling would cut. */
    margin: 0 -6px;
    padding: 8px 6px;
    list-style: none;
    overflow-x: auto;
    scroll-snap-type: x proximity;
    scroll-padding: 6px;
    scrollbar-width: none;
  }
  li {
    flex: 0 0 var(--item);
    min-width: 0;
    scroll-snap-align: start;
  }
</style>
