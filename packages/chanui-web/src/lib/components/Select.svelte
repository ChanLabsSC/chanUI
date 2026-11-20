<script lang="ts">
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import { ChevronDown, CircleX } from '@lucide/svelte';

  type Option = { value: string; label: string; disabled?: boolean };
  type Props = Omit<HTMLSelectAttributes, 'value'> & {
    label: string;
    options: Option[];
    value?: string;
    help?: string;
    error?: string;
  };

  let { label, options, value = $bindable(''), help, error, ...rest }: Props = $props();
  const id = $props.id();
  const describedBy = $derived([error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined);
</script>

<div class="chanui-field">
  <label class="chanui-field-label" for={id}>{label}</label>
  <div class="chanui-field-box">
    <select {...rest} {id} class="chanui-control" bind:value aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}>
      {#each options as option (option.value)}
        <option value={option.value} disabled={option.disabled}>{option.label}</option>
      {/each}
    </select>
    <span class="chanui-field-icon" style="right: 14px"><ChevronDown size={18} aria-hidden="true" /></span>
  </div>
  {#if error}
    <span class="chanui-field-error" id="{id}-error"><CircleX size={16} aria-hidden="true" />{error}</span>
  {/if}
  {#if help}
    <span class="chanui-field-help" id="{id}-help">{help}</span>
  {/if}
</div>
