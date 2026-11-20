<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    checked?: boolean;
    disabled?: boolean;
    onchange?: (checked: boolean) => void;
    children: Snippet;
  };

  let { checked = $bindable(false), disabled = false, onchange, children }: Props = $props();
  const id = $props.id();

  function toggle() {
    checked = !checked;
    onchange?.(checked);
  }
</script>

<span class="chanui-switch" class:disabled>
  <button type="button" role="switch" aria-checked={checked} aria-labelledby="{id}-label" {disabled} onclick={toggle}>
    <span class="thumb"></span>
  </button>
  <!-- Le texte est cliquable comme le bouton. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <span id="{id}-label" onclick={() => !disabled && toggle()}>{@render children()}</span>
</span>

<style>
  .chanui-switch {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    min-height: var(--chanui-size-touch-min);
    cursor: pointer;
  }
  .disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  button {
    position: relative;
    flex: none;
    width: 48px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-border-strong);
    cursor: inherit;
    transition: background var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .thumb {
    position: absolute;
    top: 4px;
    left: 4px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--chanui-color-surface);
    transition:
      translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft),
      background var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  [aria-checked='true'] {
    background: var(--chanui-color-accent);
  }
  [aria-checked='true'] .thumb {
    translate: 20px 0;
    background: var(--chanui-color-on-accent);
  }
</style>
