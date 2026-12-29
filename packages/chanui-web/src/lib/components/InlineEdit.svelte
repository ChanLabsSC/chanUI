<script lang="ts">
  import { tick } from 'svelte';
  import { Pencil } from '@lucide/svelte';
  import { t } from '../i18n';

  type Props = {
    /** What is edited, e.g. “Playlist name”. */
    label: string;
    value: string;
    /** Called with the new text, trimmed; never empty nor unchanged. */
    onsave: (value: string) => void;
    maxlength?: number;
    disabled?: boolean;
  };

  let { label, value = $bindable(), onsave, maxlength, disabled = false }: Props = $props();
  let editing = $state(false);
  let draft = $state('');
  let input = $state<HTMLInputElement>();
  let button = $state<HTMLButtonElement>();

  async function start() {
    draft = value;
    editing = true;
    await tick();
    input?.select();
  }
  async function stop(save: boolean, refocus: boolean) {
    // Leaving the page of the field also fires blur: only the first call counts.
    if (!editing) return;
    editing = false;
    const next = draft.trim();
    if (save && next && next !== value) {
      value = next;
      onsave(next);
    }
    if (!refocus) return;
    await tick();
    button?.focus();
  }
  function onkeydown(e: KeyboardEvent) {
    if (e.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return;
    e.preventDefault();
    // Escape must not close the dialog around as well.
    e.stopPropagation();
    stop(e.key === 'Enter', true);
  }
</script>

<!-- Takes the font of its parent: put it in a title, a table cell… -->
<span class="chanui-inline">
  {#if editing}
    <!-- The invisible copy gives the field the width of its text. -->
    <span class="copy" aria-hidden="true">{draft || ' '}</span>
    <input bind:this={input} bind:value={draft} aria-label={label} {maxlength} {onkeydown} onblur={() => stop(true, false)} />
  {:else}
    <button bind:this={button} type="button" {disabled} aria-label="{t('edit')} {label}: {value}" onclick={start}>
      <span class="text">{value}</span><Pencil size={16} aria-hidden="true" />
    </button>
  {/if}
</span>

<style>
  .chanui-inline {
    position: relative;
    display: inline-grid;
    max-width: 100%;
    /* The text stays lined up with what is above and below. */
    margin-left: -9px;
    font: inherit;
  }
  button, input, .copy {
    grid-area: 1 / 1;
    box-sizing: border-box;
    min-width: 0;
    min-height: var(--chanui-size-control-s);
    padding: 2px 8px;
    border: 1px solid transparent;
    border-radius: var(--chanui-radius-field);
    font: inherit;
    color: inherit;
  }
  button {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--chanui-space-8);
    background: transparent;
    text-align: left;
    cursor: text;
  }
  /* 44 px target. */
  button::after {
    content: '';
    position: absolute;
    inset: -4px 0;
  }
  button:disabled {
    cursor: default;
  }
  button:disabled > :global(svg) {
    display: none;
  }
  button > :global(svg) {
    flex: none;
    color: var(--chanui-color-text-muted);
  }
  .text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .copy {
    visibility: hidden;
    min-width: 120px;
    padding-right: 32px;
    overflow: hidden;
    white-space: pre;
  }
  input {
    width: 100%;
    border-color: var(--chanui-color-accent);
    background: var(--chanui-color-input);
    box-shadow: 0 0 0 3px var(--chanui-color-accent-soft);
    outline: none;
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  @media (hover: hover) and (pointer: fine) {
    button:hover:not(:disabled) {
      background: var(--chanui-color-active);
    }
  }
</style>
