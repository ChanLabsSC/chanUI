<script lang="ts">
  import type { Component } from 'svelte';

  export type BottomTab = { id: string; label: string; icon: Component<any>; href?: string; badge?: number };
  type Props = {
    label: string;
    tabs: BottomTab[];
    current: string;
    onselect?: (id: string) => void;
    /** Collée en bas de l'écran (sinon elle suit le flux, pour un aperçu). */
    fixed?: boolean;
  };

  let { label, tabs, current = $bindable(), onselect, fixed = true }: Props = $props();
</script>

<!-- Navigation principale sur téléphone : 3 à 5 destinations, toujours visibles. -->
<nav class="chanui-bottom-tabs" class:fixed aria-label={label}>
  {#each tabs as tab (tab.id)}
    {@const Icon = tab.icon}
    {@const active = tab.id === current}
    <a href={tab.href ?? `#${tab.id}`} class:active aria-current={active ? 'page' : undefined}
      onclick={(e) => { if (!tab.href) e.preventDefault(); current = tab.id; onselect?.(tab.id); }}>
      <span class="pill">
        <Icon size={22} aria-hidden="true" />
        {#if tab.badge}<span class="badge">{tab.badge > 99 ? '99+' : tab.badge}</span>{/if}
      </span>
      <span class="label">{tab.label}</span>
    </a>
  {/each}
</nav>

<style>
  .chanui-bottom-tabs {
    display: flex;
    justify-content: space-around;
    padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-bar);
  }
  .fixed {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 700;
  }
  a {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-height: 56px;
    justify-content: center;
    border-radius: 16px;
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
  }
  .pill {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 60px;
    height: 30px;
    border-radius: var(--chanui-radius-pill);
    transition: background var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .active {
    color: var(--chanui-color-accent-text);
  }
  .active .pill {
    background: var(--chanui-color-accent-soft);
  }
  .badge {
    position: absolute;
    top: -4px;
    right: 6px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    box-sizing: border-box;
    border-radius: 9px;
    background: var(--chanui-color-danger);
    color: var(--chanui-color-on-danger);
    font: var(--chanui-typography-small);
    font-size: 11px;
    font-weight: var(--chanui-font-weight-bold);
    line-height: 18px;
    text-align: center;
  }
  a:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
</style>
