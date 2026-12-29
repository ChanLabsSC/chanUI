<script lang="ts">
  import type { Component } from 'svelte';
  import CopyButton from './CopyButton.svelte';
  import TextField from './TextField.svelte';

  type Props = { label: string; value: string; help?: string; icon?: Component<any> };
  let { label, value, help, icon }: Props = $props();
</script>

<TextField {label} {help} {icon} {value} readonly onfocus={(e) => e.currentTarget.select()}>
  {#snippet end()}<CopyButton text={value} />{/snippet}
</TextField>
