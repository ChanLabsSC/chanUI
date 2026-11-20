<script lang="ts">
  import { X } from '@lucide/svelte';
  import { t } from '../i18n';

  type Props = {
    label: string;
    tags?: string[];
    placeholder?: string;
    help?: string;
    /** Nombre maximal d'étiquettes. */
    max?: number;
    disabled?: boolean;
  };

  let { label, tags = $bindable([]), placeholder = '', help, max = Infinity, disabled = false }: Props = $props();
  const id = $props.id();
  let draft = $state('');
  let input: HTMLInputElement;
  let status = $state('');

  function add() {
    const name = draft.trim().replace(/,$/, '').trim();
    if (!name || tags.length >= max) return;
    // Pas de doublon, sans tenir compte des majuscules.
    if (!tags.some((x) => x.toLowerCase() === name.toLowerCase())) {
      tags = [...tags, name];
      status = t('tagAdded', { name });
    }
    draft = '';
  }
  function remove(i: number) {
    status = t('tagRemoved', { name: tags[i] });
    tags = tags.filter((_, k) => k !== i);
    input.focus();
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add();
    } else if (e.key === 'Backspace' && !draft && tags.length) remove(tags.length - 1);
  }
</script>

<div class="chanui-field">
  <label class="chanui-field-label" for={id}>{label}</label>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="chanui-control box" class:disabled onclick={() => input.focus()}>
    <ul class="tags" aria-label={label}>
      {#each tags as tag, i (tag)}
        <li>
          <span>{tag}</span>
          <button type="button" aria-label={t('removeTag', { name: tag })} {disabled} onclick={(e) => { e.stopPropagation(); remove(i); }}>
            <X size={14} aria-hidden="true" />
          </button>
        </li>
      {/each}
    </ul>
    <input bind:this={input} {id} bind:value={draft} {placeholder} {disabled} onkeydown={onKey} onblur={add}
      aria-describedby={help ? `${id}-help` : undefined} enterkeyhint="done" />
  </div>
  {#if help}<span class="chanui-field-help" id="{id}-help">{help}</span>{/if}
  <span class="sr" aria-live="polite">{status}</span>
</div>

<style>
  .box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    height: auto;
    min-height: var(--chanui-size-control-m);
    padding: 5px 8px;
    cursor: text;
  }
  .box:focus-within {
    border-color: var(--chanui-color-accent);
    box-shadow: 0 0 0 3px var(--chanui-color-accent-soft);
  }
  .tags {
    display: contents;
    list-style: none;
  }
  li {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    height: 32px;
    padding-left: 12px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
    font: var(--chanui-typography-label);
  }
  li button {
    position: relative;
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
  /* Cible tactile de 44 px autour du petit bouton. */
  li button::after {
    content: '';
    position: absolute;
    inset: -8px;
  }
  @media (hover: hover) and (pointer: fine) {
    li button:hover {
      background: var(--chanui-color-surface);
    }
  }
  li button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  input {
    flex: 1;
    min-width: 120px;
    height: 32px;
    padding: 0 6px;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body);
    outline: none;
  }
  input::placeholder {
    color: var(--chanui-color-text-muted);
  }
  .disabled {
    opacity: 0.5;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
