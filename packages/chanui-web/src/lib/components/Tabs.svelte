<script lang="ts">
  import type { Snippet } from 'svelte';
  import { rovingKeydown } from '../keyboard';

  type Tab = { id: string; label: string };
  type Props = {
    tabs: Tab[];
    selected?: string;
    /** Nom accessible de la liste d'onglets. */
    label: string;
    /** Contenu du panneau de l'onglet actif. */
    children: Snippet<[string]>;
  };

  let { tabs, selected = $bindable(tabs[0]?.id), label, children }: Props = $props();
  const id = $props.id();
</script>

<div class="chanui-tabs">
  <div role="tablist" aria-label={label} tabindex="-1"
    onkeydown={(e) => rovingKeydown(e, tabs.length, tabs.findIndex((t) => t.id === selected), (i) => (selected = tabs[i].id), 'horizontal')}>
    {#each tabs as tab (tab.id)}
      <button type="button" role="tab" id="{id}-{tab.id}" aria-selected={tab.id === selected}
        aria-controls="{id}-panel" tabindex={tab.id === selected ? 0 : -1} onclick={() => (selected = tab.id)}>
        {tab.label}
      </button>
    {/each}
  </div>
  <div role="tabpanel" id="{id}-panel" aria-labelledby="{id}-{selected}" tabindex="0" class="panel">
    {@render children(selected)}
  </div>
</div>

<style>
  [role='tablist'] {
    display: flex;
    gap: 18px;
    border-bottom: 1px solid var(--chanui-color-border);
    overflow-x: auto;
  }
  [role='tab'] {
    min-height: var(--chanui-size-touch-min);
    padding: 0 4px;
    margin-bottom: -1px;
    border: 0;
    border-bottom: 3px solid transparent;
    background: none;
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-body);
    font-weight: var(--chanui-font-weight-medium);
    white-space: nowrap;
    cursor: pointer;
    transition:
      color var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft),
      border-color var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  @media (hover: hover) and (pointer: fine) {
    [role='tab']:hover {
      color: var(--chanui-color-text);
    }
  }
  [aria-selected='true'] {
    color: var(--chanui-color-text);
    font-weight: var(--chanui-font-weight-bold);
    border-bottom-color: var(--chanui-color-accent);
  }
  [role='tab']:focus-visible, .panel:focus-visible {
    outline: none;
    border-radius: 6px;
    box-shadow: var(--chanui-focus-ring);
  }
  .panel {
    padding-top: var(--chanui-space-16);
  }
</style>
