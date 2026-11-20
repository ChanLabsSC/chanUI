<script lang="ts">
  import type { HTMLTextareaAttributes } from 'svelte/elements';
  import { CircleX } from '@lucide/svelte';

  type Props = Omit<HTMLTextareaAttributes, 'value'> & { label: string; value?: string; help?: string; error?: string };

  let { label, value = $bindable(''), help, error, rows = 3, ...rest }: Props = $props();
  const id = $props.id();
  const describedBy = $derived([error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined);
</script>

<div class="chanui-field">
  <label class="chanui-field-label" for={id}>{label}</label>
  <textarea {...rest} {id} {rows} class="chanui-control" bind:value aria-invalid={error ? 'true' : undefined}
    aria-describedby={describedBy}></textarea>
  {#if error}
    <span class="chanui-field-error" id="{id}-error"><CircleX size={16} aria-hidden="true" />{error}</span>
  {/if}
  {#if help}
    <span class="chanui-field-help" id="{id}-help">{help}</span>
  {/if}
</div>
