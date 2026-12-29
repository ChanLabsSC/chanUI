<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Ellipsis } from '@lucide/svelte';
  import { t } from '../i18n';
  import BottomSheet from './BottomSheet.svelte';
  import BottomTabs from './BottomTabs.svelte';
  import Sidebar, { type SidebarItem } from './Sidebar.svelte';

  type Props = {
    /** Destinations: sidebar on wide screens, bottom tabs on phones (past five, the rest goes under “More”). */
    items: SidebarItem[];
    current?: string;
    collapsed?: boolean;
    heading?: string;
    brand?: string;
    /** Place and look of the navigation on wide screens: see `Sidebar`. */
    side?: 'left' | 'right' | 'top';
    compact?: boolean;
    floating?: boolean;
    onselect?: (id: string) => void;
    /** Usually a `TopBar`. */
    topbar?: Snippet;
    /** Fixed under the content, above the bottom tabs (e.g. `NowPlayingBar`). */
    player?: Snippet;
    children: Snippet;
    /** `div` when the page already has its `<main>`. */
    as?: 'main' | 'div';
    /** Height of the shell (CSS value). */
    height?: string;
  };

  let {
    items, current = $bindable(items[0]?.id), collapsed = $bindable(false), heading, brand, side = 'left', compact = false, floating = false, onselect, topbar, player, children,
    as = 'main', height = '100dvh',
  }: Props = $props();
  const id = $props.id();
  let moreOpen = $state(false);

  const main = $derived(items.length > 5 ? items.slice(0, 4) : items);
  const rest = $derived(items.slice(main.length));
  const tabs = $derived(rest.length ? [...main, { id: `${id}-more`, label: t('more'), icon: Ellipsis }] : main);
  const tab = $derived(rest.some((i) => i.id === current) ? `${id}-more` : current);

  function select(next: string) {
    if (next === `${id}-more`) {
      moreOpen = true;
      return;
    }
    moreOpen = false;
    current = next;
    onselect?.(next);
  }
</script>

<!-- The width of the shell decides, not the window: it also works inside a frame. -->
<div class="chanui-shell" style:height>
  <a class="skip" href="#{id}-main" onclick={(e) => { e.preventDefault(); document.getElementById(`${id}-main`)?.focus(); }}>{t('skipToContent')}</a>
  <div class="layout" class:stacked={side === 'top'}>
    <Sidebar {items} bind:current bind:collapsed {heading} {brand} {side} {compact} {floating} {onselect} />
    <div class="column">
      {@render topbar?.()}
      <svelte:element this={as} id="{id}-main" class="content" tabindex="-1">{@render children()}</svelte:element>
      {#if player}<div class="player">{@render player()}</div>{/if}
      <div class="tabs"><BottomTabs label={heading ?? t('mainNavigation')} fixed={false} {tabs} bind:current={() => tab ?? '', () => {}} onselect={select} /></div>
    </div>
  </div>
</div>
{#if rest.length}
  <BottomSheet bind:open={moreOpen} title={t('more')}>
    <nav class="more" aria-label={t('more')}>
      {#each rest as item (item.id)}
        {@const Icon = item.icon}
        <svelte:element this={item.href ? 'a' : 'button'} href={item.href} type={item.href ? undefined : 'button'} role={item.href ? 'link' : 'button'} tabindex="0"
          aria-current={item.id === current ? 'page' : undefined} onclick={() => select(item.id)}>
          <Icon size={20} aria-hidden="true" />{item.label}
        </svelte:element>
      {/each}
    </nav>
  </BottomSheet>
{/if}

<style>
  .chanui-shell {
    container-type: inline-size;
    position: relative;
    background: var(--chanui-color-background);
    overflow: hidden;
  }
  .layout {
    display: flex;
    height: 100%;
    width: 100%;
  }
  .stacked {
    flex-direction: column;
  }
  .column {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .content {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: var(--chanui-space-24);
    outline: none;
  }
  .skip {
    position: absolute;
    top: var(--chanui-space-8);
    left: var(--chanui-space-8);
    z-index: 900;
    padding: 10px 18px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-surface);
    color: var(--chanui-color-accent-text);
    font: var(--chanui-typography-label);
    translate: 0 -200%;
  }
  .skip:focus {
    translate: none;
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .tabs {
    display: none;
  }
  /* Tablet breakpoint of the tokens: a container query cannot read a CSS variable. */
  @container (max-width: 767px) {
    .layout > :global(.chanui-sidebar) {
      display: none;
    }
    .tabs {
      display: block;
    }
    .content {
      padding: var(--chanui-space-16);
    }
  }
  .more {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-size-sidebar-gap);
  }
  .more :is(a, button) {
    display: flex;
    align-items: center;
    gap: 14px;
    height: var(--chanui-size-sidebar-item);
    padding: 0 13px;
    border: 0;
    border-radius: 16px;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body-bold);
    text-decoration: none;
    cursor: pointer;
  }
  .more [aria-current='page'] {
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
  }
  .more :focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
</style>
