<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { enter, exit } from '../motion';
  import Button from './Button.svelte';

  type TriggerProps = { 'aria-haspopup': 'dialog'; 'aria-expanded': boolean; 'aria-controls': string | undefined; onclick: () => void };
  type Props = {
    /** Name of the panel, and text of the default button. */
    label: string;
    open?: boolean;
    /** Icon alone instead of the text (the label stays the accessible name). */
    icon?: Component<any>;
    align?: 'start' | 'end';
    side?: 'bottom' | 'top';
    width?: string;
    /** Your own button: spread the received attributes on it. */
    trigger?: Snippet<[TriggerProps]>;
    /** Free content; receives a function that closes the panel. */
    children: Snippet<[() => void]>;
  };

  let { label, open = $bindable(false), icon, align = 'start', side = 'bottom', width = '320px', trigger, children }: Props = $props();
  const id = $props.id();
  let root: HTMLElement;
  let panel = $state<HTMLElement>();

  $effect(() => {
    if (open) panel?.focus();
  });

  function close() {
    open = false;
    root.querySelector<HTMLElement>('[aria-haspopup="dialog"]')?.focus();
  }
  function onkeydown(e: KeyboardEvent) {
    // A list or a menu open inside handles Escape first.
    if (e.key !== 'Escape' || !open || e.defaultPrevented) return;
    e.preventDefault();
    e.stopPropagation();
    close();
  }
  function onfocusout(e: FocusEvent) {
    if (e.relatedTarget && !root.contains(e.relatedTarget as Node)) open = false;
  }
  const triggerProps = $derived<TriggerProps>({
    'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-controls': open ? id : undefined, onclick: () => (open ? close() : (open = true)),
  });
</script>

<svelte:window onpointerdown={(e) => open && !root.contains(e.target as Node) && (open = false)} />

<div bind:this={root} class="chanui-popover" role="presentation" {onkeydown} {onfocusout}>
  {#if trigger}{@render trigger(triggerProps)}
  {:else if icon}<Button {...triggerProps} variant="ghost" {icon} {label} />
  {:else}<Button {...triggerProps} variant="secondary">{label}<ChevronDown size={16} aria-hidden="true" /></Button>{/if}
  {#if open}
    <div bind:this={panel} {id} role="dialog" aria-label={label} tabindex="-1" class="panel {align} {side}" style:--width={width}
      in:enter={{ y: side === 'top' ? 4 : -4, scale: 0.97 }} out:exit={{ y: side === 'top' ? 4 : -4, scale: 0.97 }}>
      {@render children(close)}
    </div>
  {/if}
</div>

<style>
  .chanui-popover {
    position: relative;
    display: inline-block;
  }
  .panel {
    position: absolute;
    z-index: 800;
    box-sizing: border-box;
    width: min(var(--width), calc(100vw - 2 * var(--chanui-space-16)));
    padding: var(--chanui-space-16);
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text);
    box-shadow: var(--chanui-shadow-popover);
  }
  .panel:focus {
    outline: none;
  }
  .bottom { top: calc(100% + 8px); }
  .top { bottom: calc(100% + 8px); }
  .start { left: 0; transform-origin: top left; }
  .end { right: 0; transform-origin: top right; }
  .top.start { transform-origin: bottom left; }
  .top.end { transform-origin: bottom right; }
</style>
