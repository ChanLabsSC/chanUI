<script lang="ts">
  import { rovingKeydown } from '../keyboard';

  type Option = { value: string; label: string };
  let { options, value = $bindable(options[0]?.value), label }: { options: Option[]; value?: string; label: string } = $props();
</script>

<div class="chanui-segmented" role="radiogroup" aria-label={label} tabindex="-1"
  onkeydown={(e) => rovingKeydown(e, options.length, options.findIndex((o) => o.value === value), (i) => (value = options[i].value))}>
  {#each options as option (option.value)}
    <button type="button" role="radio" aria-checked={option.value === value} tabindex={option.value === value ? 0 : -1}
      onclick={() => (value = option.value)}>{option.label}</button>
  {/each}
</div>

<style>
  .chanui-segmented {
    display: inline-flex;
    align-self: flex-start;
    padding: 4px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-active);
  }
  button {
    height: var(--chanui-size-control-s);
    padding: 0 18px;
    border: 0;
    border-radius: var(--chanui-radius-pill);
    background: transparent;
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-bold);
    cursor: pointer;
    transition:
      background var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft),
      color var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft),
      box-shadow var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  button:hover {
    color: var(--chanui-color-text);
  }
  [aria-checked='true'] {
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text);
    box-shadow: var(--chanui-shadow-card);
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
</style>
