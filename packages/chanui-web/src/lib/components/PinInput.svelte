<script lang="ts">
  import { CircleX } from '@lucide/svelte';

  type Props = {
    label: string;
    value?: string;
    length?: number;
    /** Dots instead of the characters. */
    secret?: boolean;
    /** Letters too (written in capitals); digits only otherwise. */
    letters?: boolean;
    help?: string;
    error?: string;
    disabled?: boolean;
    /** `one-time-code` lets the phone offer the code it received. */
    autocomplete?: 'one-time-code' | 'off';
    /** `none` with an `OnScreenKeyboard`. */
    inputmode?: 'none';
    oncomplete?: (value: string) => void;
  };

  let {
    label, value = $bindable(''), length = 6, secret = false, letters = false, help, error, disabled = false, autocomplete = 'off', inputmode, oncomplete,
  }: Props = $props();
  const id = $props.id();
  const describedBy = $derived([error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined);
  const cells = $derived(Array.from({ length }, (_, i) => value[i] ?? ''));

  function oninput(e: Event & { currentTarget: HTMLInputElement }) {
    const input = e.currentTarget;
    // Pasted codes come with spaces or dashes.
    const next = input.value.toUpperCase().replace(letters ? /[^A-Z0-9]/g : /\D/g, '').slice(0, length);
    const completed = next.length === length && next !== value;
    value = next;
    input.value = next;
    if (completed) oncomplete?.(next);
  }
  /** The cells only show the end of the code: typing always continues there, unless everything is selected. */
  function toEnd(e: Event & { currentTarget: HTMLInputElement }) {
    const input = e.currentTarget;
    if (input.selectionStart === input.selectionEnd) input.setSelectionRange(input.value.length, input.value.length);
  }
</script>

<div class="chanui-field">
  <label class="chanui-field-label" for={id}>{label}</label>
  <!-- One real field under the cells: pasting, password managers and screen readers work as usual. -->
  <div class="cells" class:invalid={error} class:disabled>
    {#each cells as c, i (i)}
      <span class="cell" class:next={i === Math.min(value.length, length - 1)} aria-hidden="true">{#if c}{#if secret}<span class="dot"></span>{:else}{c}{/if}{/if}</span>
    {/each}
    <input {id} type={secret ? 'password' : 'text'} {value} {disabled} {autocomplete} inputmode={inputmode ?? (letters ? 'text' : 'numeric')}
      autocapitalize="characters" spellcheck="false" aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy}
      {oninput} onkeydown={toEnd} onclick={toEnd} />
  </div>
  {#if error}<span class="chanui-field-error" id="{id}-error"><CircleX size={16} aria-hidden="true" />{error}</span>{/if}
  {#if help}<span class="chanui-field-help" id="{id}-help">{help}</span>{/if}
</div>

<style>
  .cells {
    position: relative;
    align-self: flex-start;
    display: flex;
    gap: var(--chanui-space-8);
    max-width: 100%;
  }
  .cell {
    flex: 0 1 var(--chanui-size-control-m);
    min-width: 0;
    width: var(--chanui-size-control-m);
    height: var(--chanui-size-control-l);
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--chanui-color-border-strong);
    border-radius: var(--chanui-radius-input);
    background: var(--chanui-color-input);
    font: var(--chanui-typography-title3);
    transition:
      border-color var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      box-shadow var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--chanui-color-text);
  }
  .invalid .cell {
    border-color: var(--chanui-color-danger-text);
  }
  .cells:has(input:focus) .next {
    border-color: var(--chanui-color-accent);
    box-shadow: 0 0 0 3px var(--chanui-color-accent-soft);
  }
  .disabled {
    opacity: 0.5;
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0;
    opacity: 0;
    /* 16 px: below that, phones zoom in on the field. */
    font-size: 16px;
    cursor: text;
  }
  input:disabled {
    cursor: not-allowed;
  }
</style>
