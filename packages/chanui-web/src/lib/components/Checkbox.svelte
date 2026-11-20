<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLInputAttributes } from 'svelte/elements';

  type Props = Omit<HTMLInputAttributes, 'type' | 'checked'> & { checked?: boolean; children: Snippet };

  let { checked = $bindable(false), children, ...rest }: Props = $props();
</script>

<label class="chanui-check" class:disabled={rest.disabled}>
  <input {...rest} type="checkbox" bind:checked />
  <span>{@render children()}</span>
</label>

<style>
  .chanui-check {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: var(--chanui-size-touch-min);
    cursor: pointer;
  }
  .disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  input {
    width: 20px;
    height: 20px;
    margin: 0;
    flex: none;
    accent-color: var(--chanui-color-accent);
    cursor: inherit;
  }
  input:focus-visible {
    outline: var(--chanui-size-focus-ring-width) solid var(--chanui-color-accent);
    outline-offset: var(--chanui-size-focus-ring-gap);
  }
</style>
