<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { CircleX } from '@lucide/svelte';

  type Props = Omit<HTMLInputAttributes, 'value'> & {
    label: string;
    value?: string;
    help?: string;
    /** Message d'erreur : le champ passe en état invalide. */
    error?: string;
    /** Icône Lucide à gauche (ex. `Search`). */
    icon?: Component<any>;
    /** Small button at the end of the field (36 px). */
    end?: Snippet;
  };

  let { label, value = $bindable(''), help, error, icon, end, type = 'text', ...rest }: Props = $props();
  const id = $props.id();
  const describedBy = $derived([error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined);
</script>

<div class="chanui-field">
  <label class="chanui-field-label" for={id}>{label}</label>
  <div class="chanui-field-box">
    {#if icon}
      {@const Icon = icon}
      <span class="chanui-field-icon" style="left: 14px"><Icon size={18} aria-hidden="true" /></span>
    {/if}
    <input {...rest} {id} {type} class="chanui-control" style:padding-left={icon ? '44px' : undefined} class:has-end={end}
      bind:value aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} />
    {#if end}<span class="chanui-field-end">{@render end()}</span>{/if}
  </div>
  {#if error}
    <span class="chanui-field-error" id="{id}-error"><CircleX size={16} aria-hidden="true" />{error}</span>
  {/if}
  {#if help}
    <span class="chanui-field-help" id="{id}-help">{help}</span>
  {/if}
</div>
