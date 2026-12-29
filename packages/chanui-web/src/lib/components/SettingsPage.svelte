<script lang="ts" module>
  import type { Component } from 'svelte';
  export type SettingsSection = { id: string; label: string; icon?: Component<any> };
</script>

<script lang="ts">
  import { setContext, type Snippet } from 'svelte';
  import { Search } from '@lucide/svelte';
  import { t } from '../i18n';
  import TextField from './TextField.svelte';

  type Props = {
    sections: SettingsSection[];
    current?: string;
    /** Content of a section: `SettingGroup` elements. The search looks at the label and description of their rows. */
    section: Snippet<[string]>;
  };

  let { sections, current = $bindable(sections[0]?.id), section }: Props = $props();
  let query = $state('');
  setContext('chanui-settings', { get query() { return query; } });
</script>

<div class="chanui-settings-page">
  <div class="side">
    <TextField type="search" label={t('searchSettings')} icon={Search} bind:value={query} />
    <nav aria-label={t('settings')}>
      {#each sections as s (s.id)}
        {@const Icon = s.icon}
        <button type="button" aria-current={!query.trim() && s.id === current ? 'true' : undefined} onclick={() => { current = s.id; query = ''; }}>
          {#if Icon}<Icon size={20} aria-hidden="true" />{/if}{s.label}
        </button>
      {/each}
    </nav>
  </div>
  <!-- Every section stays in the page: a search or another section loses nothing being typed. -->
  <div class="content">
    {#each sections as s (s.id)}<div class="section" hidden={!query.trim() && s.id !== current}>{@render section(s.id)}</div>{/each}
    <p class="none">{t('noResults')}</p>
  </div>
</div>

<style>
  .chanui-settings-page {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    gap: var(--chanui-space-32);
    align-items: start;
  }
  .side, nav, .section {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .side {
    gap: var(--chanui-space-16);
  }
  nav {
    gap: var(--chanui-size-sidebar-gap);
  }
  nav button {
    flex: none;
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: var(--chanui-size-sidebar-item);
    padding: 0 14px;
    border: 0;
    border-radius: 16px;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body-bold);
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }
  nav button > :global(svg) {
    color: var(--chanui-color-text-muted);
  }
  nav button[aria-current] {
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
  }
  nav button[aria-current] > :global(svg) {
    color: inherit;
  }
  nav button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  @media (hover: hover) and (pointer: fine) {
    nav button:not([aria-current]):hover {
      background: var(--chanui-color-active);
    }
  }
  .section {
    gap: var(--chanui-space-24);
  }
  .section + .section {
    margin-top: var(--chanui-space-24);
  }
  .section[hidden], .section:not(:has(:global(.chanui-setting:not([hidden])))) {
    display: none;
  }
  .section > :global(.chanui-settings:not(:has(.chanui-setting:not([hidden])))) {
    display: none;
  }
  .none {
    margin: 0;
    padding: var(--chanui-space-24) 0;
    color: var(--chanui-color-text-muted);
  }
  .content:has(:global(.chanui-setting:not([hidden]))) .none {
    display: none;
  }
  @media (max-width: 767px) {
    .chanui-settings-page {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--chanui-space-24);
    }
    nav {
      flex-direction: row;
      margin: 0 -6px;
      padding: 6px;
      overflow-x: auto;
    }
  }
</style>
