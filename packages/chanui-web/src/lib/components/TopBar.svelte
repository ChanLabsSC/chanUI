<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Search } from '@lucide/svelte';
  import { t } from '../i18n';

  type App = { label: string; href: string; current?: boolean };
  type Props = {
    /** Nom affiché à côté du logo. */
    brand?: string;
    apps?: App[];
    /** Ouvre la palette de commandes ; le bouton n'apparaît que si fourni. */
    onsearch?: () => void;
    /** Boutons à droite (notifications, avatar…). */
    actions?: Snippet;
  };

  let { brand = 'Chan', apps = [], onsearch, actions }: Props = $props();
</script>

<header class="chanui-topbar">
  <a class="brand" href="/">
    <span class="logo" aria-hidden="true">{brand.charAt(0)}</span>
    <span>{brand}</span>
  </a>
  {#if apps.length}
    <nav aria-label={t('applications')}>
      {#each apps as app (app.href)}
        <a href={app.href} aria-current={app.current ? 'page' : undefined}>{app.label}</a>
      {/each}
    </nav>
  {/if}
  <span class="spacer"></span>
  {#if onsearch}
    <button type="button" class="search" onclick={onsearch}>
      <Search size={16} aria-hidden="true" />
      <span class="search-label">{t('search')}</span>
      <kbd>Ctrl K</kbd>
    </button>
  {/if}
  {@render actions?.()}
</header>

<style>
  .chanui-topbar {
    display: flex;
    align-items: center;
    gap: 14px;
    height: 64px;
    box-sizing: border-box;
    padding: 0 var(--chanui-space-24);
    border-bottom: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-bar);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    color: inherit;
    text-decoration: none;
    font: var(--chanui-typography-body-bold);
    font-size: 17px;
    border-radius: var(--chanui-radius-field);
  }
  .logo {
    width: 32px;
    height: 32px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  nav {
    display: flex;
    gap: 4px;
  }
  nav a {
    display: inline-flex;
    align-items: center;
    min-height: 36px;
    padding: 0 14px;
    border-radius: var(--chanui-radius-pill);
    color: var(--chanui-color-text-muted);
    text-decoration: none;
    font: var(--chanui-typography-label);
    transition:
      background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      color var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  @media (hover: hover) and (pointer: fine) {
    nav a:hover {
      color: var(--chanui-color-text);
      background: var(--chanui-color-active);
    }
  }
  nav a[aria-current='page'] {
    color: var(--chanui-color-text);
    background: var(--chanui-color-active);
  }
  .spacer {
    flex: 1;
  }
  .search {
    display: inline-flex;
    align-items: center;
    gap: var(--chanui-space-8);
    height: 40px;
    padding: 0 14px;
    border-radius: var(--chanui-radius-pill);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-background);
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
    cursor: pointer;
  }
  kbd {
    font: var(--chanui-typography-mono);
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--chanui-color-active);
  }
  a:focus-visible, button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  @media (max-width: 767px) {
    nav, .search-label, kbd {
      display: none;
    }
    .chanui-topbar {
      padding: 0 var(--chanui-space-16);
    }
  }
</style>
