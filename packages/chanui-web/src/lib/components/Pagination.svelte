<script lang="ts" module>
  /** Pages visibles : première, dernière, la courante et ses voisines ; `null` pour « … ». */
  export function visiblePages(current: number, total: number): (number | null)[] {
    const keep = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total));
    const sorted = [...keep].sort((a, b) => a - b);
    return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1] > 1 ? [null, n] : [n]));
  }
</script>

<script lang="ts">
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { t } from '../i18n';

  let { page = $bindable(1), pages }: { page?: number; pages: number } = $props();
</script>

<nav class="chanui-pagination" aria-label={t('pagination')}>
  <button type="button" aria-label={t('previous')} disabled={page <= 1} onclick={() => page--}>
    <ChevronLeft size={18} aria-hidden="true" />
  </button>
  {#each visiblePages(page, pages) as n, i (n ?? `gap-${i}`)}
    {#if n === null}
      <span class="gap" aria-hidden="true">…</span>
    {:else}
      <button type="button" aria-label={t('page', { n })} aria-current={n === page ? 'page' : undefined} onclick={() => (page = n)}>{n}</button>
    {/if}
  {/each}
  <button type="button" aria-label={t('next')} disabled={page >= pages} onclick={() => page++}>
    <ChevronRight size={18} aria-hidden="true" />
  </button>
</nav>

<style>
  .chanui-pagination {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }
  button {
    min-width: var(--chanui-size-touch-min);
    height: var(--chanui-size-touch-min);
    padding: 0 8px;
    border: 0;
    border-radius: var(--chanui-radius-pill);
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-bold);
    cursor: pointer;
    transition: background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  @media (hover: hover) and (pointer: fine) {
    button:hover:not(:disabled):not([aria-current]) {
      background: var(--chanui-color-active);
    }
  }
  [aria-current='page'] {
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .gap {
    padding: 0 4px;
    color: var(--chanui-color-text-muted);
  }
</style>
