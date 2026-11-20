<script lang="ts">
  import type { Snippet } from 'svelte';
  import { enter, exit } from '../motion';

  type Props = {
    text: string;
    placement?: 'top' | 'bottom' | 'right';
    /** Reçoit les attributs à poser sur l'élément déclencheur (un vrai bouton ou lien). */
    children: Snippet<[{ 'aria-describedby': string }]>;
  };

  let { text, placement = 'top', children }: Props = $props();
  const id = $props.id();
  let open = $state(false);
  const offset = $derived(placement === 'right' ? { x: -4 } : { y: placement === 'top' ? 4 : -4 });
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<span class="chanui-tooltip-anchor" role="presentation" onmouseenter={() => (open = true)} onmouseleave={() => (open = false)}
  onfocusin={() => (open = true)} onfocusout={() => (open = false)}>
  {@render children({ 'aria-describedby': id })}
  <!-- Texte toujours présent pour aria-describedby ; la bulle visible est décorative. -->
  <span {id} role="tooltip" class="chanui-sr-only">{text}</span>
  {#if open}
    <span class="chanui-tooltip {placement}" aria-hidden="true">
      <span class="bubble" in:enter={{ ...offset, speed: 'press' }} out:exit={offset}>{text}</span>
    </span>
  {/if}
</span>

<style>
  .chanui-tooltip-anchor {
    position: relative;
    display: inline-flex;
  }
  .chanui-tooltip {
    position: absolute;
    z-index: 900;
    pointer-events: none;
    white-space: nowrap;
  }
  .top { bottom: calc(100% + 8px); left: 50%; translate: -50% 0; }
  .bottom { top: calc(100% + 8px); left: 50%; translate: -50% 0; }
  .right { left: calc(100% + 12px); top: 50%; translate: 0 -50%; }
  .bubble {
    display: block;
    padding: 7px 12px;
    border-radius: var(--chanui-radius-field);
    background: var(--chanui-color-text);
    color: var(--chanui-color-background);
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-medium);
  }
</style>
