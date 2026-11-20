<script lang="ts">
  import type { Component } from 'svelte';
  import { ChevronsLeft } from '@lucide/svelte';
  import { t } from '../i18n';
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
    onselect?: (id: string) => void;
  };

  let { items, current = $bindable(items[0]?.id), collapsed = $bindable(false), heading, brand = 'Chan', onselect }: Props = $props();

  const index = $derived(Math.max(0, items.findIndex((i) => i.id === current)));

  function select(id: string) {
    current = id;
    onselect?.(id);
  }
</script>

<aside class="chanui-sidebar" class:collapsed aria-label={t('mainNavigation')}>
  <div class="brand">
    <span class="logo" aria-hidden="true">{brand.charAt(0)}</span>
    <span class="fade">{brand}</span>
  </div>

  {#if heading}<div class="heading fade" aria-hidden={collapsed}>{heading}</div>{/if}

  <nav aria-label={heading ?? t('mainNavigation')}>
    <span class="indicator" style:translate="0 calc({index} * (var(--chanui-size-sidebar-item) + var(--chanui-size-sidebar-gap)))"></span>
    {#each items as item (item.id)}
      {@const Icon = item.icon}
      {#snippet entry(extra: Record<string, string>)}
        {#if item.href}
          <a {...extra} class="item" href={item.href} aria-current={item.id === current ? 'page' : undefined}
            aria-label={collapsed ? item.label : undefined} onclick={() => select(item.id)}>
            <Icon size={20} aria-hidden="true" /><span class="fade">{item.label}</span>
          </a>
        {:else}
          <button {...extra} type="button" class="item" aria-current={item.id === current ? 'page' : undefined}
            aria-label={collapsed ? item.label : undefined} onclick={() => select(item.id)}>
            <Icon size={20} aria-hidden="true" /><span class="fade">{item.label}</span>
          </button>
        {/if}
      {/snippet}
      {#if collapsed}
        <Tooltip text={item.label} placement="right">{#snippet children(props)}{@render entry(props)}{/snippet}</Tooltip>
      {:else}
        {@render entry({})}
      {/if}
    {/each}
  </nav>

  <span class="spacer"></span>
  <button type="button" class="item toggle" aria-expanded={!collapsed} aria-label={collapsed ? t('expandMenu') : t('collapseMenu')}
    onclick={() => (collapsed = !collapsed)}>
    <ChevronsLeft size={20} aria-hidden="true" class="chevron" />
    <span class="fade" aria-hidden="true">{t('collapseMenu')}</span>
  </button>
</aside>

<style>
  .chanui-sidebar {
    box-sizing: border-box;
    width: var(--chanui-size-sidebar-open);
    flex: none;
    height: 100%;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    border-right: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-bar);
    overflow: hidden;
    transition: width var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  .collapsed {
    width: var(--chanui-size-sidebar-collapsed);
    overflow: visible;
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
      opacity var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter) var(--chanui-motion-duration-press),
      translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter) var(--chanui-motion-duration-press);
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
    height: var(--chanui-size-sidebar-item);
    border-radius: 16px;
    background: var(--chanui-color-accent-soft);
    transition: translate var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  .item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 14px;
    box-sizing: border-box;
    width: 100%;
    height: var(--chanui-size-sidebar-item);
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
  .item:hover:not([aria-current='page']) {
    background: var(--chanui-color-active);
    color: var(--chanui-color-text);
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
  .collapsed .toggle :global(.chevron) {
    rotate: 180deg;
  }
</style>
