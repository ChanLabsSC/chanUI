<script lang="ts">
  import { Check } from '@lucide/svelte';

  type Option = { value: string; label: string; count?: number };
  type Props = {
    /** Accessible name of the group. */
    label: string;
    options: Option[];
    selected?: string[];
    /** `false`: one filter at a time, a second click turns it off. */
    multiple?: boolean;
    onchange?: (selected: string[]) => void;
  };

  let { label, options, selected = $bindable([]), multiple = true, onchange }: Props = $props();

  function toggle(value: string) {
    if (selected.includes(value)) selected = selected.filter((v) => v !== value);
    else selected = multiple ? [...selected, value] : [value];
    onchange?.(selected);
  }
</script>

<div class="chanui-chips" role="group" aria-label={label}>
  {#each options as option (option.value)}
    {@const on = selected.includes(option.value)}
    <button type="button" aria-pressed={on} onclick={() => toggle(option.value)}>
      {#if on}<Check size={16} aria-hidden="true" />{/if}
      {option.label}
      {#if option.count !== undefined}<span class="count">{option.count}</span>{/if}
    </button>
  {/each}
</div>

<style>
  .chanui-chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--chanui-space-8);
  }
  button {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: var(--chanui-size-control-s);
    padding: 0 14px;
    border: 1px solid var(--chanui-color-border-strong);
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text);
    font: var(--chanui-typography-label);
    white-space: nowrap;
    cursor: pointer;
    transition:
      background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      border-color var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  /* 44 px touch target around the 36 px chip. */
  button::after {
    content: '';
    position: absolute;
    inset: -5px 0;
  }
  button[aria-pressed='true'] {
    border-color: transparent;
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
  }
  @media (hover: hover) and (pointer: fine) {
    button[aria-pressed='false']:hover {
      background: var(--chanui-color-active);
    }
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .count {
    color: var(--chanui-color-text-muted);
    font-weight: var(--chanui-font-weight-regular);
  }
  [aria-pressed='true'] .count {
    color: inherit;
  }
</style>
