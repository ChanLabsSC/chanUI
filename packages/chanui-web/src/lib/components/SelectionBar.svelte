<script lang="ts">
  import type { Snippet } from 'svelte';
  import { X } from '@lucide/svelte';
  import { t } from '../i18n';
  import { enter, exit } from '../motion';
  import Button from './Button.svelte';

  type Props = {
    /** Selected items; the bar leaves at 0. */
    count: number;
    /** Items that can be selected, for “Select all”. */
    total?: number;
    onclear: () => void;
    onselectall?: () => void;
    /** Buttons. */
    children: Snippet;
  };

  let { count, total, onclear, onselectall, children }: Props = $props();
</script>

<!-- Put it right after the list: it stays at the bottom of the screen until the end of the list. -->
<div class="chanui-selection">
  <span class="chanui-sr-only" role="status">{count ? t('selectedCount', { n: count }) : ''}</span>
  {#if count}
    <div class="bar" role="group" aria-label={t('selectedCount', { n: count })} in:enter={{ y: 14 }} out:exit={{ y: 14 }}>
      <Button variant="ghost" size="s" icon={X} label={t('clearSelection')} onclick={onclear} />
      <span class="count">{t('selectedCount', { n: count })}</span>
      {#if onselectall && total !== undefined && count < total}<Button variant="ghost" size="s" onclick={onselectall}>{t('selectAllCount', { n: total })}</Button>{/if}
      <div class="actions">{@render children()}</div>
    </div>
  {/if}
</div>

<style>
  .chanui-selection {
    position: sticky;
    bottom: var(--chanui-space-16);
    z-index: 700;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }
  .bar {
    pointer-events: auto;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--chanui-space-8);
    max-width: 100%;
    box-sizing: border-box;
    padding: var(--chanui-space-8);
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-window);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
  }
  .count {
    padding-right: var(--chanui-space-8);
    font: var(--chanui-typography-label);
    font-variant-numeric: tabular-nums;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--chanui-space-8);
  }
</style>
