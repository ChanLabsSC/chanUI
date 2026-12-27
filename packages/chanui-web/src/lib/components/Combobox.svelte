<script lang="ts">
  import { Check, ChevronDown, CircleX, X } from '@lucide/svelte';
  import { t } from '../i18n';
  import { enter, exit } from '../motion';
  import { normalize } from '../text';
  import Spinner from './Spinner.svelte';

  type Option = { value: string; label: string; hint?: string; disabled?: boolean };
  type Props = {
    label: string;
    options: Option[];
    /** Chosen value (single choice). */
    value?: string;
    /** Several choices: read and write `values`. */
    multiple?: boolean;
    values?: string[];
    placeholder?: string;
    help?: string;
    error?: string;
    disabled?: boolean;
    /** Results come from the app: called with the typed text, `options` is shown unfiltered. */
    onsearch?: (query: string) => void;
    loading?: boolean;
    /** Name sent with the form (hidden fields). */
    name?: string;
    onchange?: (value: string | string[]) => void;
  };

  let {
    label, options, value = $bindable(''), multiple = false, values = $bindable([]), placeholder, help, error,
    disabled = false, onsearch, loading = false, name, onchange,
  }: Props = $props();
  const id = $props.id();
  const describedBy = $derived([error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined);

  let open = $state(false);
  let query = $state('');
  let active = $state(-1);
  let status = $state('');
  let box: HTMLElement;
  let input: HTMLInputElement;
  let list = $state<HTMLElement>();
  /** Labels already seen: a chosen option keeps its name when a new search no longer returns it. */
  const known = new Map<string, string>();
  const labelOf = (v: string) => {
    const found = options.find((o) => o.value === v)?.label;
    if (found !== undefined) known.set(v, found);
    return found ?? known.get(v) ?? v;
  };

  const chosen = $derived(multiple ? values : value ? [value] : []);
  const shown = $derived(onsearch || !query ? options : options.filter((o) => normalize(o.label).includes(normalize(query))));
  // Typed text while open; the chosen label otherwise.
  const text = $derived(open ? query : multiple || !value ? '' : labelOf(value));

  $effect(() => {
    if (open && active >= 0) list?.querySelector(`#${CSS.escape(`${id}-${active}`)}`)?.scrollIntoView({ block: 'nearest' });
  });

  function step(from: number, dir: 1 | -1) {
    for (let i = from + dir; i >= 0 && i < shown.length; i += dir) if (!shown[i].disabled) return i;
    return from;
  }
  function show() {
    if (disabled || open) return;
    query = '';
    onsearch?.('');
    open = true;
    active = shown.findIndex((o) => chosen.includes(o.value) && !o.disabled);
    if (active < 0) active = step(-1, 1);
  }
  function close() {
    open = false;
    query = '';
  }
  function choose(o: Option | undefined) {
    if (!o || o.disabled) return;
    known.set(o.value, o.label);
    if (multiple) {
      values = values.includes(o.value) ? values.filter((v) => v !== o.value) : [...values, o.value];
      status = t('selectedCount', { n: values.length });
      onchange?.(values);
    } else {
      close();
      if (o.value === value) return;
      value = o.value;
      onchange?.(value);
    }
  }
  function remove(v: string) {
    status = t('tagRemoved', { name: labelOf(v) });
    if (multiple) values = values.filter((x) => x !== v);
    else value = '';
    onchange?.(multiple ? values : '');
    input.focus();
  }
  function onInput() {
    const typed = input.value;
    if (!open) show();
    query = typed;
    onsearch?.(typed);
    active = step(-1, 1);
  }
  function onKey(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (open) active = step(active, e.key === 'ArrowDown' ? 1 : -1);
      else show();
    } else if (e.key === 'Enter' && open) choose(shown[active]);
    else if (e.key === 'Escape' && open) {
      // Closes the list only, not the dialog around it.
      e.stopPropagation();
      close();
    } else if (e.key === 'Backspace' && multiple && !query && values.length) remove(values.at(-1)!);
    else return;
    e.preventDefault();
  }
</script>

<div class="chanui-field">
  <label class="chanui-field-label" for={id}>{label}</label>
  <div bind:this={box} class="chanui-field-box" onfocusout={(e) => !box.contains(e.relatedTarget as Node | null) && close()}>
    <!-- Clicking anywhere in the box goes to the text field, which handles the keyboard. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="chanui-control box" class:invalid={error} class:disabled onclick={() => { input.focus(); show(); }}>
      {#if multiple}
        {#each values as v (v)}
          <span class="chip">
            <span>{labelOf(v)}</span>
            <button type="button" aria-label={t('removeTag', { name: labelOf(v) })} {disabled} onclick={(e) => { e.stopPropagation(); remove(v); }}>
              <X size={14} aria-hidden="true" />
            </button>
          </span>
        {/each}
      {/if}
      <input bind:this={input} {id} type="text" role="combobox" value={text} {disabled} autocomplete="off" spellcheck="false"
        placeholder={open && value && !multiple ? labelOf(value) : chosen.length ? undefined : placeholder}
        aria-expanded={open} aria-controls="{id}-list" aria-autocomplete="list"
        aria-activedescendant={open && shown[active] ? `${id}-${active}` : undefined}
        aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} oninput={onInput} onkeydown={onKey} />
      {#if loading}<Spinner size={18} />{:else}<span class="chevron" class:open><ChevronDown size={18} aria-hidden="true" /></span>{/if}
    </div>
    {#if open}
      <!-- mousedown: keeps the focus in the text field. -->
      <div class="popup" onmousedown={(e) => e.preventDefault()} role="presentation" in:enter={{ y: -4 }} out:exit={{ y: -4 }}>
        <div bind:this={list} id="{id}-list" role="listbox" aria-label={label} aria-multiselectable={multiple || undefined} tabindex="-1">
          {#each shown as option, i (option.value)}
            {@const on = chosen.includes(option.value)}
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <div id="{id}-{i}" role="option" tabindex="-1" aria-selected={on} aria-disabled={option.disabled || undefined}
              class:active={i === active} onpointermove={() => !option.disabled && (active = i)} onclick={() => choose(option)}>
              <span class="name">{option.label}</span>
              {#if option.hint}<span class="hint">{option.hint}</span>{/if}
              {#if on}<Check size={18} aria-hidden="true" />{/if}
            </div>
          {/each}
        </div>
        {#if !shown.length}<p class="empty">{loading ? t('loading') : t('noResults')}</p>{/if}
      </div>
    {/if}
  </div>
  {#if name}{#each multiple ? values : [value] as v (v)}<input type="hidden" {name} value={v} />{/each}{/if}
  <span class="chanui-sr-only" role="status">{open && !shown.length && !loading ? t('noResults') : status}</span>
  {#if error}
    <span class="chanui-field-error" id="{id}-error"><CircleX size={16} aria-hidden="true" />{error}</span>
  {/if}
  {#if help}
    <span class="chanui-field-help" id="{id}-help">{help}</span>
  {/if}
</div>

<style>
  .chanui-field {
    position: relative;
  }
  .box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    height: auto;
    min-height: var(--chanui-size-control-m);
    padding: 5px 40px 5px 8px;
    cursor: text;
  }
  .box:focus-within {
    border-color: var(--chanui-color-accent);
    box-shadow: 0 0 0 3px var(--chanui-color-accent-soft);
  }
  .box.invalid {
    border-color: var(--chanui-color-danger-text);
  }
  .disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  input {
    flex: 1;
    min-width: 80px;
    height: 32px;
    padding: 0 6px;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body);
    text-overflow: ellipsis;
    outline: none;
  }
  input::placeholder {
    color: var(--chanui-color-text-muted);
  }
  .box > :global(.chanui-spinner), .chevron {
    position: absolute;
    top: 13px;
    right: 14px;
  }
  .chevron {
    display: flex;
    color: var(--chanui-color-text-muted);
    pointer-events: none;
    transition: rotate var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .chevron.open {
    rotate: 180deg;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    max-width: 100%;
    height: 32px;
    box-sizing: border-box;
    padding-left: 12px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
    font: var(--chanui-typography-label);
  }
  .chip > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chip button {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    margin-right: 2px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }
  /* 44 px touch target around the small button. */
  .chip button::after {
    content: '';
    position: absolute;
    inset: -8px;
  }
  .chip button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .popup {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 800;
    width: 100%;
    box-sizing: border-box;
    max-height: 320px;
    overflow-y: auto;
    padding: var(--chanui-space-8);
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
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
    /* Long lists: options out of view are not laid out. */
    content-visibility: auto;
    contain-intrinsic-height: 42px;
  }
  [role='option'].active {
    background: var(--chanui-color-active);
  }
  [role='option'][aria-disabled='true'] {
    opacity: 0.45;
    cursor: not-allowed;
  }
  [role='option'] :global(svg) {
    flex: none;
    color: var(--chanui-color-accent-text);
  }
  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .hint {
    flex: none;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .empty {
    margin: 0;
    padding: var(--chanui-space-12);
    text-align: center;
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
  @media (hover: hover) and (pointer: fine) {
    .chip button:hover {
      background: var(--chanui-color-surface);
    }
  }
</style>
