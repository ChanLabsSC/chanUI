<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n';
  import { enter, exit } from '../motion';
  import type { MenuItem } from './Menu.svelte';

  type Props = {
    items: MenuItem[];
    /** Nom du menu pour les lecteurs d'écran. */
    label?: string;
    /** Zone qui ouvre le menu : clic droit, appui long, touche Menu ou Maj+F10. */
    children: Snippet;
  };

  let { items, label = t('contextMenu'), children }: Props = $props();
  let open = $state(false);
  let pos = $state({ x: 0, y: 0 });
  let zone: HTMLElement;
  let menu = $state<HTMLElement>();
  let returnTo: HTMLElement | null = null;

  const focusables = () => [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];

  async function onContext(e: MouseEvent) {
    e.preventDefault();
    returnTo = document.activeElement as HTMLElement | null;
    // Au clavier, le navigateur envoie l'évènement sans position : le menu s'ouvre au coin de l'élément.
    const fromKeyboard = e.clientX === 0 && e.clientY === 0;
    const r = (fromKeyboard ? (e.target as HTMLElement) : zone).getBoundingClientRect();
    pos = fromKeyboard ? { x: r.left + 8, y: r.bottom - 8 } : { x: e.clientX, y: e.clientY };
    open = true;
    await Promise.resolve();
    // Reste dans l'écran : bascule à gauche ou au-dessus s'il le faut.
    const m = menu!.getBoundingClientRect();
    pos = {
      x: Math.max(8, Math.min(pos.x, innerWidth - m.width - 8)),
      y: pos.y + m.height > innerHeight - 8 ? Math.max(8, pos.y - m.height) : pos.y,
    };
    focusables()[0]?.focus();
  }
  function close(restore = true) {
    open = false;
    if (restore) returnTo?.focus();
  }
  function choose(item: MenuItem) {
    close();
    item.onselect();
  }
  function onKey(e: KeyboardEvent) {
    const list = focusables();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => list[(n + list.length) % list.length]?.focus();
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(list.length - 1);
    else if (e.key === 'Escape') close();
    else if (e.key === 'Tab') return close(false);
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onpointerdown={(e) => open && !menu?.contains(e.target as Node) && close(false)} onwheel={() => open && close(false)}
  onblur={() => open && close(false)} />

<div bind:this={zone} class="chanui-context" oncontextmenu={onContext} role="presentation">
  {@render children()}
</div>
{#if open}
  <div bind:this={menu} class="list" role="menu" aria-label={label} tabindex="-1" style:left="{pos.x}px" style:top="{pos.y}px"
    onkeydown={onKey} in:enter={{ scale: 0.97, instant: false }} out:exit={{ scale: 0.97 }}>
    {#each items as item, i (i)}
      {#if item.separator}<div role="separator" class="sep"></div>{/if}
      <button type="button" role="menuitem" tabindex="-1" class:danger={item.danger} disabled={item.disabled}
        onclick={() => choose(item)}>
        {#if item.icon}
          {@const Icon = item.icon}
          <Icon size={18} aria-hidden="true" />
        {/if}
        <span class="label">{item.label}</span>
        {#if item.shortcut}<kbd>{item.shortcut}</kbd>{/if}
      </button>
    {/each}
  </div>
{/if}

<style>
  .list {
    position: fixed;
    z-index: 900;
    box-sizing: border-box;
    min-width: 220px;
    padding: var(--chanui-space-8);
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
    transform-origin: top left;
  }
  [role='menuitem'] {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    width: 100%;
    height: 42px;
    padding: 0 var(--chanui-space-12);
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-label);
    text-align: left;
    cursor: pointer;
  }
  [role='menuitem']:focus-visible {
    outline: none;
    background: var(--chanui-color-active);
  }
  @media (hover: hover) and (pointer: fine) {
    [role='menuitem']:hover {
      background: var(--chanui-color-active);
    }
  }
  [role='menuitem']:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .danger {
    color: var(--chanui-color-danger-text);
  }
  .label {
    flex: 1;
  }
  kbd {
    font: var(--chanui-typography-mono);
    color: var(--chanui-color-text-muted);
  }
  .sep {
    height: 1px;
    margin: 6px 4px;
    background: var(--chanui-color-border);
  }
</style>
