<script lang="ts">
  import type { Component } from 'svelte';
  import { Search } from '@lucide/svelte';
  import { t } from '../i18n';
  import Dialog from './Dialog.svelte';

  export type Command = { id: string; label: string; onselect: () => void; icon?: Component<any>; hint?: string };
  export type CommandGroup = { label: string; items: Command[] };

  type Props = {
    open?: boolean;
    groups: CommandGroup[];
    /** Ouvre et ferme la palette avec Ctrl K (ou Cmd K). */
    hotkey?: boolean;
  };

  let { open = $bindable(false), groups, hotkey = true }: Props = $props();
  const id = $props.id();
  let query = $state('');
  let active = $state(0);

  const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const filtered = $derived(
    groups
      .map((g) => ({ ...g, items: g.items.filter((c) => normalize(c.label).includes(normalize(query))) }))
      .filter((g) => g.items.length),
  );
  const flat = $derived(filtered.flatMap((g) => g.items));

  $effect(() => {
    query;
    active = 0;
  });

  function run(command: Command) {
    open = false;
    command.onselect();
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') active = (active + 1) % Math.max(1, flat.length);
    else if (e.key === 'ArrowUp') active = (active - 1 + flat.length) % Math.max(1, flat.length);
    else if (e.key === 'Enter' && flat[active]) run(flat[active]);
    else return;
    e.preventDefault();
  }

  function onGlobalKey(e: KeyboardEvent) {
    if (hotkey && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      open = !open;
      query = '';
    }
  }
</script>

<svelte:window onkeydown={onGlobalKey} />

{#if open}
  <Dialog onclose={() => (open = false)} label={t('commandPalette')} position="top" width="600px" instant>
    <div class="search">
      <Search size={20} aria-hidden="true" />
      <!-- svelte-ignore a11y_autofocus -->
      <input bind:value={query} type="text" role="combobox" aria-expanded="true" aria-controls="{id}-list"
        aria-activedescendant={flat[active] ? `${id}-${flat[active].id}` : undefined} aria-autocomplete="list"
        aria-label={t('search')} placeholder={t('searchEverywhere')} autocomplete="off" autofocus onkeydown={onKey} />
      <kbd>Esc</kbd>
    </div>
    <div id="{id}-list" role="listbox" aria-label={t('commandPalette')} class="list">
      {#each filtered as group, g (group.label)}
        <div role="group" aria-labelledby="{id}-g{g}">
          <div class="group" id="{id}-g{g}">{group.label}</div>
          {#each group.items as command (command.id)}
            {@const i = flat.indexOf(command)}
            <!-- Sélection à la souris ; le clavier passe par le champ (aria-activedescendant). -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <div role="option" tabindex="-1" id="{id}-{command.id}" aria-selected={i === active} class="option"
              onclick={() => run(command)} onmousemove={() => (active = i)}>
              {#if command.icon}
                {@const Icon = command.icon}
                <span class="icon"><Icon size={18} aria-hidden="true" /></span>
              {/if}
              <span class="label">{command.label}</span>
              {#if command.hint}<span class="hint">{command.hint}</span>{/if}
            </div>
          {/each}
        </div>
      {:else}
        <p class="empty">{t('noResults')}</p>
      {/each}
    </div>
  </Dialog>
{/if}

<style>
  .search {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    height: 56px;
    padding: 0 18px;
    border-bottom: 1px solid var(--chanui-color-border);
    color: var(--chanui-color-text-muted);
  }
  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body);
    font-size: 16px;
    outline: none;
  }
  input::placeholder {
    color: var(--chanui-color-text-muted);
  }
  kbd {
    font: var(--chanui-typography-mono);
    padding: 3px 8px;
    border-radius: 8px;
    background: var(--chanui-color-active);
  }
  .list {
    max-height: min(420px, 60dvh);
    overflow-y: auto;
    padding: var(--chanui-space-8);
  }
  .group {
    padding: 8px 12px 4px;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chanui-color-text-muted);
  }
  .option {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    min-height: var(--chanui-size-touch-min);
    padding: 0 var(--chanui-space-12);
    border-radius: 12px;
    cursor: pointer;
  }
  .option[aria-selected='true'] {
    background: var(--chanui-color-active);
  }
  .icon {
    display: flex;
    color: var(--chanui-color-text-muted);
  }
  .label {
    flex: 1;
    font: var(--chanui-typography-label);
  }
  .hint {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .empty {
    margin: 0;
    padding: var(--chanui-space-24);
    text-align: center;
    color: var(--chanui-color-text-muted);
  }
</style>
