<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { enter, exit } from '../motion';

  export type MenuItem = {
    label: string;
    onselect: () => void;
    icon?: Component<any>;
    /** Raccourci affiché (ex. « E »). */
    shortcut?: string;
    danger?: boolean;
    disabled?: boolean;
    /** Trait de séparation avant cet élément. */
    separator?: boolean;
  };
  type Props = {
    label: string;
    items: MenuItem[];
    /** Icône seule à la place du libellé (le libellé devient le nom accessible). */
    icon?: Component<any>;
    align?: 'start' | 'end';
    /** Your own trigger: spread the received properties on a `Button`. */
    trigger?: Snippet<[TriggerProps]>;
  };
  type TriggerProps = {
    'aria-haspopup': 'menu';
    'aria-expanded': boolean;
    'aria-controls': string | undefined;
    onclick: () => void;
    onkeydown: (e: KeyboardEvent) => void;
  };

  let { label, items, icon, align = 'start', trigger }: Props = $props();
  const id = $props.id();
  let open = $state(false);
  let root: HTMLElement;
  let menu = $state<HTMLElement>();

  const focusables = () => [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];

  async function show(focus: 'first' | 'last' = 'first') {
    open = true;
    await Promise.resolve();
    const list = focusables();
    (focus === 'first' ? list[0] : list.at(-1))?.focus();
  }
  function close(returnFocus = true) {
    open = false;
    if (returnFocus) root.querySelector<HTMLElement>('[aria-haspopup="menu"]')?.focus();
  }
  function choose(item: MenuItem) {
    close();
    item.onselect();
  }

  function onTriggerKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      show(e.key === 'ArrowDown' ? 'first' : 'last');
    }
  }
  function onMenuKey(e: KeyboardEvent) {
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
  const triggerProps = $derived<TriggerProps>({
    'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': open ? id : undefined, onclick: () => (open ? close() : show()), onkeydown: onTriggerKey,
  });
</script>

<svelte:window onpointerdown={(e) => open && !menu?.parentElement?.contains(e.target as Node) && close(false)} />

<div bind:this={root} class="chanui-menu">
  {#if trigger}{@render trigger(triggerProps)}{:else}
  <button {...triggerProps} type="button" class="trigger" class:icon-only={icon} aria-label={icon ? label : undefined}>
    {#if icon}
      {@const Icon = icon}
      <Icon size={18} aria-hidden="true" />
    {:else}
      {label}<ChevronDown size={16} aria-hidden="true" />
    {/if}
  </button>
  {/if}
  {#if open}
    <div bind:this={menu} {id} role="menu" aria-label={label} tabindex="-1" class="list {align}" onkeydown={onMenuKey}
      in:enter={{ y: -4, scale: 0.97 }} out:exit={{ y: -4, scale: 0.97 }}>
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
</div>

<style>
  .chanui-menu {
    position: relative;
    display: inline-block;
  }
  .trigger {
    display: inline-flex;
    align-items: center;
    gap: var(--chanui-space-8);
    height: var(--chanui-size-control-m);
    padding: 0 20px;
    border: 1px solid var(--chanui-color-border-strong);
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body-bold);
    cursor: pointer;
    transition: background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .trigger[aria-expanded='true'] {
    background: var(--chanui-color-active);
  }
  @media (hover: hover) and (pointer: fine) {
    .trigger:hover {
      background: var(--chanui-color-active);
    }
  }
  .icon-only {
    width: var(--chanui-size-control-m);
    padding: 0;
    justify-content: center;
    border-color: transparent;
    background: transparent;
    color: var(--chanui-color-text-muted);
  }
  .list {
    position: absolute;
    top: calc(100% + 8px);
    z-index: 800;
    box-sizing: border-box;
    min-width: 240px;
    padding: var(--chanui-space-8);
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
    transform-origin: top left;
  }
  .start { left: 0; }
  .end { right: 0; transform-origin: top right; }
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
      outline: none;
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
  .trigger:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
</style>
