<script lang="ts">
  // Base commune de Modal et CommandPalette : <dialog> natif (piège du focus, Échap, inertie du fond).
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';
  import { enter, exit } from '../motion';

  type Props = {
    onclose: () => void;
    labelledby?: string;
    label?: string;
    describedby?: string;
    /** Position verticale : centrée ou en haut (palette). */
    position?: 'center' | 'top';
    width?: string;
    /** Ni animation ni fondu : pour ce qui s'ouvre au clavier des dizaines de fois par jour. */
    instant?: boolean;
    children: Snippet;
  };

  let { onclose, labelledby, label, describedby, position = 'center', width = '440px', instant = false, children }: Props = $props();
  let dialog: HTMLDialogElement;
  const previous = document.activeElement as HTMLElement | null;

  onMount(() => {
    dialog.showModal();
    return () => previous?.focus();
  });
</script>

<dialog bind:this={dialog} class="chanui-dialog {position}" class:instant aria-labelledby={labelledby} aria-label={label}
  aria-describedby={describedby} style:--width={width}
  oncancel={(e) => { e.preventDefault(); onclose(); }}
  onclick={(e) => e.target === dialog && onclose()}>
  <div class="panel" in:enter|global={{ y: 8, scale: 0.96, speed: 'slow', instant }} out:exit|global={{ y: 8, scale: 0.96, speed: 'base', instant }}
    onoutrostart={() => dialog.classList.add('closing')}>
    {@render children()}
  </div>
</dialog>

<style>
  .chanui-dialog {
    box-sizing: border-box;
    width: min(var(--width), calc(100vw - 2 * var(--chanui-space-16)));
    max-width: none;
    max-height: calc(100dvh - 2 * var(--chanui-space-16));
    margin: auto;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    overflow: visible;
  }
  .top {
    margin-top: 12vh;
  }
  .chanui-dialog::backdrop {
    background: var(--chanui-shadow-overlay);
    animation: chanui-backdrop-in var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  /* Classe posée à la main : pendant la sortie, Svelte 5 ne met plus à jour le bloc, un class:closing ne s'appliquerait jamais. */
  .chanui-dialog:global(.closing)::backdrop {
    opacity: 0;
    animation: chanui-backdrop-out var(--chanui-motion-duration-base) var(--chanui-motion-easing-exit);
  }
  @keyframes -global-chanui-backdrop-in {
    from { opacity: 0; }
  }
  @keyframes -global-chanui-backdrop-out {
    from { opacity: 1; }
    to { opacity: 0; }
  }
  .instant::backdrop, .instant:global(.closing)::backdrop {
    animation: none;
  }
  .panel {
    border-radius: var(--chanui-radius-window);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
    overflow: hidden;
  }
</style>
