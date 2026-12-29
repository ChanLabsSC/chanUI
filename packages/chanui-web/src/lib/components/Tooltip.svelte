<script lang="ts" module>
  /** Jusqu'à quand une infobulle voisine peut s'ouvrir tout de suite, sans animation. */
  let warmUntil = 0;
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { duration, enter, exit } from '../motion';

  type Props = {
    text: string;
    placement?: 'top' | 'bottom' | 'right' | 'left';
    /** Reçoit les attributs à poser sur l'élément déclencheur (un vrai bouton ou lien). */
    children: Snippet<[{ 'aria-describedby': string }]>;
  };

  let { text, placement = 'top', children }: Props = $props();
  const id = $props.id();
  let open = $state(false);
  let instant = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Souris : petit délai la première fois, immédiat si une infobulle vient de se fermer. Clavier : immédiat. */
  function show(fromKeyboard: boolean) {
    clearTimeout(timer);
    instant = fromKeyboard || Date.now() < warmUntil;
    if (instant) open = true;
    else timer = setTimeout(() => (open = true), duration('slow'));
  }
  function hide() {
    clearTimeout(timer);
    if (open) warmUntil = Date.now() + duration('slow');
    open = false;
  }
  const offset = $derived(placement === 'right' ? { x: -4 } : placement === 'left' ? { x: 4 } : { y: placement === 'top' ? 4 : -4 });
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && hide()} />

<span class="chanui-tooltip-anchor" role="presentation" onmouseenter={() => show(false)} onmouseleave={hide}
  onfocusin={(e) => (e.target as HTMLElement).matches(':focus-visible') && show(true)} onfocusout={hide}>
  {@render children({ 'aria-describedby': id })}
  <!-- Texte toujours présent pour aria-describedby ; la bulle visible est décorative. -->
  <span {id} role="tooltip" class="chanui-sr-only">{text}</span>
  {#if open}
    <span class="chanui-tooltip {placement}" aria-hidden="true">
      <span class="bubble" in:enter={{ ...offset, speed: 'press', instant }} out:exit={{ ...offset, instant }}>{text}</span>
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
  .left { right: calc(100% + 12px); top: 50%; translate: 0 -50%; }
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
