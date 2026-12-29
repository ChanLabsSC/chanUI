<script lang="ts">
  import { CircleX, Minus, Plus } from '@lucide/svelte';
  import { t } from '../i18n';
  import Button from './Button.svelte';

  type Props = {
    label: string;
    /** `null` while the field is empty. */
    value?: number | null;
    min?: number;
    max?: number;
    step?: number;
    /** Written after the number, e.g. “GB”. */
    unit?: string;
    help?: string;
    error?: string;
    disabled?: boolean;
    name?: string;
    onchange?: (value: number | null) => void;
  };

  let { label, value = $bindable(null), min, max, step = 1, unit, help, error, disabled = false, name, onchange }: Props = $props();
  const id = $props.id();
  let input: HTMLInputElement;
  const describedBy = $derived([unit && `${id}-unit`, error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined);

  function set(next: number | null) {
    value = next === null ? null : Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next));
    onchange?.(value);
  }
  function move(direction: 1 | -1) {
    // The browser knows the steps, the limits and the decimals.
    if (value === null || value === undefined) return set(min ?? 0);
    if (direction > 0) input.stepUp();
    else input.stepDown();
    set(input.valueAsNumber);
  }
</script>

<div class="chanui-field chanui-number">
  <label class="chanui-field-label" for={id}>{label}</label>
  <div class="chanui-field-box">
    <span class="start"><Button variant="ghost" size="s" icon={Minus} label="{t('decrease')}: {label}" disabled={disabled || (value ?? Infinity) <= (min ?? -Infinity)} onclick={() => move(-1)} /></span>
    <input bind:this={input} {id} {name} {min} {max} {step} {disabled} type="number" inputmode={step % 1 ? 'decimal' : 'numeric'} class="chanui-control"
      bind:value onchange={() => set(value ?? null)} aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} />
    {#if unit}<span class="unit" id="{id}-unit">{unit}</span>{/if}
    <span class="chanui-field-end"><Button variant="ghost" size="s" icon={Plus} label="{t('increase')}: {label}" disabled={disabled || (value ?? -Infinity) >= (max ?? Infinity)} onclick={() => move(1)} /></span>
  </div>
  {#if error}<span class="chanui-field-error" id="{id}-error"><CircleX size={16} aria-hidden="true" />{error}</span>{/if}
  {#if help}<span class="chanui-field-help" id="{id}-help">{help}</span>{/if}
</div>

<style>
  .start {
    position: absolute;
    z-index: 1;
    top: 50%;
    left: 4px;
    translate: 0 -50%;
    display: flex;
  }
  input {
    padding: 0 calc(var(--chanui-size-control-s) + 12px);
    text-align: center;
    font-variant-numeric: tabular-nums;
    appearance: textfield;
  }
  input::-webkit-inner-spin-button, input::-webkit-outer-spin-button {
    appearance: none;
    margin: 0;
  }
  .unit {
    position: absolute;
    top: 50%;
    right: calc(var(--chanui-size-control-s) + 12px);
    translate: 0 -50%;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
    pointer-events: none;
  }
</style>
