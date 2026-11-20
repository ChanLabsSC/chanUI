<script lang="ts">
  import { ChevronDown, Check, CircleX } from '@lucide/svelte';
  import { enter, exit } from '../motion';

  type Option = { value: string; label: string; disabled?: boolean };
  type Props = {
    label: string;
    options: Option[];
    value?: string;
    help?: string;
    error?: string;
    disabled?: boolean;
    /** Nom envoyé avec le formulaire (champ caché). */
    name?: string;
    onchange?: (value: string) => void;
  };

  // Liste dessinée par ChanUI : le menu d'un <select> natif suit le thème du système, pas celui de l'app.
  let { label, options, value = $bindable(''), help, error, disabled = false, name, onchange }: Props = $props();
  const id = $props.id();
  const describedBy = $derived([error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined);

  let open = $state(false);
  /** Liste calée à droite quand le champ est dans la moitié droite de l'écran (elle peut être plus large que lui). */
  let alignEnd = $state(false);
  let active = $state(-1);
  let trigger: HTMLButtonElement;
  let list = $state<HTMLElement>();
  let typed = '';
  let typedAt = 0;

  const selectedIndex = $derived(options.findIndex((o) => o.value === value));
  const current = $derived(options[selectedIndex]);

  function step(from: number, dir: 1 | -1) {
    for (let i = from + dir; i >= 0 && i < options.length; i += dir) if (!options[i].disabled) return i;
    return from;
  }
  function choose(i: number) {
    const o = options[i];
    if (!o || o.disabled) return;
    if (o.value !== value) {
      value = o.value;
      onchange?.(o.value);
    }
  }
  function show() {
    if (disabled) return;
    active = selectedIndex >= 0 ? selectedIndex : step(-1, 1);
    const r = trigger.getBoundingClientRect();
    alignEnd = r.left + r.width / 2 > innerWidth / 2;
    open = true;
  }
  function close() {
    open = false;
    trigger.focus();
  }
  $effect(() => {
    if (open && active >= 0) list?.querySelector(`#${CSS.escape(`${id}-${active}`)}`)?.scrollIntoView({ block: 'nearest' });
  });

  /** Saisie d'une lettre : va à l'option qui commence par le texte tapé (ou la lettre suivante). */
  function typeahead(key: string, from: number) {
    const now = Date.now();
    typed = now - typedAt < 600 ? typed + key.toLowerCase() : key.toLowerCase();
    typedAt = now;
    const order = options.map((_, k) => (from + 1 + k) % options.length);
    if (typed.length > 1) order.unshift(from);
    return order.find((k) => !options[k].disabled && options[k].label.toLowerCase().startsWith(typed)) ?? from;
  }

  function onKey(e: KeyboardEvent) {
    const k = e.key;
    if (!open) {
      if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter' || k === ' ') show();
      else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) choose(typeahead(k, selectedIndex));
      else return;
    } else if (k === 'ArrowDown') active = step(active, 1);
    else if (k === 'ArrowUp') active = step(active, -1);
    else if (k === 'Home') active = step(-1, 1);
    else if (k === 'End') active = step(options.length, -1);
    else if (k === 'Enter' || k === ' ') {
      choose(active);
      close();
    } else if (k === 'Escape') close();
    else if (k === 'Tab') {
      choose(active);
      open = false;
      return;
    } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) active = typeahead(k, active);
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onpointerdown={(e) => open && !trigger.parentElement?.contains(e.target as Node) && (open = false)} />

<div class="chanui-field">
  <span class="chanui-field-label" id="{id}-label">{label}</span>
  <div class="chanui-field-box">
    <button bind:this={trigger} type="button" role="combobox" class="chanui-control trigger" {disabled}
      aria-labelledby="{id}-label {id}-value" aria-haspopup="listbox" aria-expanded={open} aria-controls="{id}-list"
      aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
      aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy}
      onclick={() => (open ? close() : show())} onkeydown={onKey}>
      <span id="{id}-value" class="value">{current?.label ?? ''}</span>
    </button>
    <span class="chanui-field-icon chevron" class:open style="right: 14px"><ChevronDown size={18} aria-hidden="true" /></span>
    {#if open}
      <div bind:this={list} id="{id}-list" role="listbox" aria-labelledby="{id}-label" tabindex="-1" class="list" class:end={alignEnd}
        in:enter={{ y: -4 }} out:exit={{ y: -4 }}>
        {#each options as option, i (option.value)}
          <!-- Le focus reste sur le bouton (aria-activedescendant) : les options se choisissent à la souris ou au clavier. -->
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <div id="{id}-{i}" role="option" tabindex="-1" aria-selected={i === selectedIndex} aria-disabled={option.disabled || undefined}
            class:active={i === active} onpointermove={() => !option.disabled && (active = i)}
            onclick={() => { if (!option.disabled) { choose(i); close(); } }}>
            <span class="label">{option.label}</span>
            {#if i === selectedIndex}<Check size={18} aria-hidden="true" />{/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
  {#if name}<input type="hidden" {name} {value} />{/if}
  {#if error}
    <span class="chanui-field-error" id="{id}-error"><CircleX size={16} aria-hidden="true" />{error}</span>
  {/if}
  {#if help}
    <span class="chanui-field-help" id="{id}-help">{help}</span>
  {/if}
</div>

<style>
  .trigger {
    display: flex;
    align-items: center;
    padding-right: 40px;
    text-align: left;
    cursor: pointer;
  }
  .trigger[aria-expanded='true'] {
    border-color: var(--chanui-color-accent);
  }
  .value {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chevron :global(svg) {
    transition: rotate var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .chevron.open :global(svg) {
    rotate: 180deg;
  }
  .list {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 800;
    min-width: max(100%, 200px);
    max-width: calc(100vw - 2 * var(--chanui-space-16));
    box-sizing: border-box;
    max-height: 320px;
    overflow-y: auto;
    padding: var(--chanui-space-8);
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
  }
  .end {
    left: auto;
    right: 0;
  }
  [role='option'] {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    height: 42px;
    padding: 0 var(--chanui-space-12);
    border-radius: 12px;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-label);
    cursor: pointer;
  }
  [role='option'] :global(svg) {
    flex: none;
    color: var(--chanui-color-accent-text);
  }
  [role='option'].active {
    background: var(--chanui-color-active);
  }
  [role='option'][aria-disabled='true'] {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .label {
    flex: 1;
    white-space: nowrap;
  }
</style>
