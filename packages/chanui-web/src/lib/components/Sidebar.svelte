<script lang="ts">
  import { tick, type Component } from 'svelte';
  import { ChevronsLeft } from '@lucide/svelte';
  import { t } from '../i18n';
  import { cssEasing, duration } from '../motion';
  import Tooltip from './Tooltip.svelte';

  export type SidebarItem = { id: string; label: string; icon: Component<any>; href?: string };
  type Props = {
    items: SidebarItem[];
    /** Identifiant de l'élément actif. */
    current?: string;
    collapsed?: boolean;
    /** Titre de la section (ex. « Applications »). */
    heading?: string;
    brand?: string;
    /** `top`: the same entries in a row, above the page. */
    side?: 'left' | 'right' | 'top';
    /** Narrow bar: each name is written small under its icon. */
    compact?: boolean;
    /** Detached from the edges, like a card. */
    floating?: boolean;
    onselect?: (id: string) => void;
  };

  let { items, current = $bindable(items[0]?.id), collapsed = $bindable(false), heading, brand = 'Chan', side = 'left', compact = false, floating = false, onselect }: Props = $props();

  const index = $derived(Math.max(0, items.findIndex((i) => i.id === current)));
  /** Only the full side bar can be collapsed. */
  const folded = $derived(collapsed && !compact && side !== 'top');
  let aside: HTMLElement;
  let panel: HTMLElement;
  /** Repliée et immobile : le panneau prend sa largeur réelle pour laisser dépasser les infobulles. */
  let rest = $state(collapsed);
  // Ouverture pilotée de l'extérieur (bind:collapsed) : quitter l'état replié immobile.
  $effect(() => {
    if (!collapsed) rest = false;
  });

  /**
   * La largeur de la barre change d'un coup (une seule mise en page) ; le panneau se découpe (clip-path)
   * et le contenu voisin glisse (transform) jusqu'à sa nouvelle place.
   */
  async function toggle() {
    const before = aside.getBoundingClientRect();
    if (collapsed) {
      rest = false;
      await tick();
      void panel.offsetWidth; // le panneau reprend sa largeur pleine, encore découpé, avant d'animer
    }
    collapsed = !collapsed;
    await tick();
    const after = aside.getBoundingClientRect();
    // On the right the page does not move: the bar itself glides along the edge.
    const right = side === 'right';
    const delta = right ? before.left - after.left : before.width - after.width;
    const moved = right ? panel : (aside.nextElementSibling as HTMLElement | null);
    moved?.animate([{ transform: `translateX(${delta}px)` }, { transform: 'none' }], {
      duration: duration('slow'),
      easing: cssEasing('enter'),
    });
  }

  function select(id: string) {
    current = id;
    onselect?.(id);
  }
</script>

<aside bind:this={aside} class="chanui-sidebar {side}" class:collapsed={folded} class:rest={rest && folded} class:compact class:floating aria-label={t('mainNavigation')}>
  <div bind:this={panel} class="panel" ontransitionend={(e) => e.propertyName === 'clip-path' && collapsed && (rest = true)}>
    <div class="brand">
      <span class="logo" aria-hidden="true">{brand.charAt(0)}</span>
      <span class="fade">{brand}</span>
    </div>

    {#if heading && !compact && side !== 'top'}<div class="heading fade" aria-hidden={folded}>{heading}</div>{/if}

    <nav aria-label={heading ?? t('mainNavigation')}>
      <span class="indicator" style:translate="0 calc({index} * (var(--item) + var(--chanui-size-sidebar-gap)))"></span>
      {#each items as item (item.id)}
        {@const Icon = item.icon}
        {#snippet entry(extra: Record<string, string>)}
          {#if item.href}
            <a {...extra} class="item" href={item.href} aria-current={item.id === current ? 'page' : undefined}
              aria-label={folded ? item.label : undefined} onclick={() => select(item.id)}>
              <Icon size={20} aria-hidden="true" /><span class="fade">{item.label}</span>
            </a>
          {:else}
            <button {...extra} type="button" class="item" aria-current={item.id === current ? 'page' : undefined}
              aria-label={folded ? item.label : undefined} onclick={() => select(item.id)}>
              <Icon size={20} aria-hidden="true" /><span class="fade">{item.label}</span>
            </button>
          {/if}
        {/snippet}
        {#if folded}
          <Tooltip text={item.label} placement={side === 'right' ? 'left' : 'right'}>{#snippet children(props)}{@render entry(props)}{/snippet}</Tooltip>
        {:else}
          {@render entry({})}
        {/if}
      {/each}
    </nav>

    {#if !compact && side !== 'top'}
    <span class="spacer"></span>
    <button type="button" class="item toggle" aria-expanded={!collapsed} aria-label={collapsed ? t('expandMenu') : t('collapseMenu')}
      onclick={toggle}>
      <ChevronsLeft size={20} aria-hidden="true" class="chevron" />
      <span class="fade" aria-hidden="true">{t('collapseMenu')}</span>
    </button>
    {/if}
  </div>
</aside>

<style>
  .chanui-sidebar {
    /* Borders taken from the width of the panel. */
    --edges: 1px;
    --item: var(--chanui-size-sidebar-item);
    position: relative;
    z-index: 1;
    box-sizing: border-box;
    width: var(--chanui-size-sidebar-open);
    flex: none;
    height: 100%;
    border-right: 1px solid var(--chanui-color-border);
  }
  .collapsed {
    width: var(--chanui-size-sidebar-collapsed);
  }
  .panel {
    position: absolute;
    inset: 0 auto 0 0;
    box-sizing: border-box;
    width: var(--chanui-size-sidebar-open);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    background: var(--chanui-color-bar);
    overflow: hidden;
    clip-path: inset(0 0 0 0 round var(--round, 0));
    transition: clip-path var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  .collapsed .panel {
    clip-path: inset(0 calc(var(--chanui-size-sidebar-open) - var(--chanui-size-sidebar-collapsed) + 1px) 0 0 round var(--round, 0));
  }
  .rest .panel {
    width: calc(var(--chanui-size-sidebar-collapsed) - var(--edges));
    clip-path: none;
    overflow: visible;
    transition: none;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    height: 44px;
    padding-left: 4px;
    white-space: nowrap;
    font: var(--chanui-typography-title3);
    font-size: 18px;
  }
  .logo {
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  /* Les libellés partent vite et reviennent après l'ouverture. */
  .fade {
    white-space: nowrap;
    transition:
      opacity var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter) var(--chanui-motion-duration-stagger),
      translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter) var(--chanui-motion-duration-stagger);
  }
  .collapsed .fade {
    opacity: 0;
    translate: -8px 0;
    transition:
      opacity var(--chanui-motion-duration-press) var(--chanui-motion-easing-exit),
      translate var(--chanui-motion-duration-press) var(--chanui-motion-easing-exit);
  }
  .heading {
    height: 18px;
    padding-left: 14px;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chanui-color-text-muted);
    overflow: hidden;
  }
  nav {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--chanui-size-sidebar-gap);
  }
  nav > :global(.chanui-tooltip-anchor) {
    display: flex;
  }
  .indicator {
    position: absolute;
    inset: 0 0 auto 0;
    height: var(--item);
    border-radius: 16px;
    background: var(--chanui-color-accent-soft);
    transition: translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  .item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 14px;
    box-sizing: border-box;
    width: 100%;
    height: var(--item);
    padding: 0 13px;
    border: 0;
    border-radius: 16px;
    background: transparent;
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-body-bold);
    text-align: left;
    text-decoration: none;
    white-space: nowrap;
    overflow: hidden;
    cursor: pointer;
    transition:
      background var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft),
      color var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .item :global(svg) {
    flex: none;
  }
  @media (hover: hover) and (pointer: fine) {
    .item:hover:not([aria-current='page']) {
      background: var(--chanui-color-active);
      color: var(--chanui-color-text);
    }
  }
  .item[aria-current='page'] {
    color: var(--chanui-color-accent-text);
  }
  .item:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .spacer {
    flex: 1;
  }
  .toggle :global(.chevron) {
    transition: rotate var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  .collapsed .toggle :global(.chevron), .right .toggle :global(.chevron) {
    rotate: 180deg;
  }
  .right.collapsed .toggle :global(.chevron) {
    rotate: 0deg;
  }

  /* On the right: after the page on screen, still before it in the reading order. */
  .right {
    order: 1;
    border-right: 0;
    border-left: 1px solid var(--chanui-color-border);
  }

  .floating {
    --edges: 2px;
    --round: 23px;
    height: calc(100% - 2 * var(--chanui-space-12));
    margin: var(--chanui-space-12);
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-window);
    box-shadow: var(--chanui-shadow-card);
  }
  .floating .panel {
    border-radius: var(--round);
  }
  .floating:not(.rest) .panel {
    width: calc(var(--chanui-size-sidebar-open) - var(--edges));
  }

  /* Icon with its name under it. */
  .compact {
    --item: calc(var(--chanui-size-sidebar-item) + 14px);
    width: 108px;
  }
  .compact .panel, .floating.compact .panel {
    width: 100%;
    padding: 14px 8px;
    overflow: hidden auto;
    scrollbar-width: none;
  }
  .compact .brand {
    justify-content: center;
    padding: 0;
  }
  .compact .brand .fade {
    display: none;
  }
  .compact .item {
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    padding: 0 4px;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-medium);
  }
  .compact .item .fade {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .top {
    width: auto;
    height: auto;
    border-right: 0;
    border-bottom: 1px solid var(--chanui-color-border);
  }
  .floating.top {
    height: auto;
    border: 1px solid var(--chanui-color-border);
  }
  .top .panel, .floating.top .panel {
    position: static;
    width: auto;
    flex-direction: row;
    align-items: center;
    gap: var(--chanui-space-24);
    padding: 8px 14px;
    clip-path: none;
  }
  .top .brand {
    flex: none;
  }
  .top nav {
    flex: 1;
    min-width: 0;
    flex-direction: row;
    /* Room for the focus ring, which scrolling would cut. */
    margin: -6px;
    padding: 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .top .item {
    flex: none;
    width: auto;
    gap: 10px;
    padding: 0 16px 0 14px;
  }
  .top.compact .item {
    width: 92px;
    gap: 4px;
    padding: 0 4px;
  }
  /* The entries have different widths: the colour changes in place. */
  .top .indicator {
    display: none;
  }
  .top .item[aria-current='page'] {
    background: var(--chanui-color-accent-soft);
  }
</style>
