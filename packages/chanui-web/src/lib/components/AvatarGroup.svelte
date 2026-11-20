<script lang="ts">
  import Avatar from './Avatar.svelte';

  let { names, max = 3, label }: { names: string[]; max?: number; label: string } = $props();
  const shown = $derived(names.slice(0, max));
  const rest = $derived(names.length - shown.length);
</script>

<span class="chanui-avatar-group" role="img" aria-label="{label} : {names.join(', ')}">
  {#each shown as name, i (i)}<Avatar {name} decorative />{/each}
  {#if rest > 0}<span class="more" aria-hidden="true">+{rest}</span>{/if}
</span>

<style>
  .chanui-avatar-group {
    display: inline-flex;
    padding-left: 10px;
  }
  .chanui-avatar-group > :global(*) {
    margin-left: -10px;
    box-shadow: 0 0 0 2px var(--chanui-color-background);
  }
  .more {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--chanui-color-active);
    font: var(--chanui-font-weight-bold) 14px/1 var(--chanui-font-family-sans);
  }
</style>
