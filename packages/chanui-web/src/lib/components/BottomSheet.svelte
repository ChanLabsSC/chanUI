<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n';
  import { duration, easing } from '../motion';

  type Props = {
    open?: boolean;
    title: string;
    children: Snippet;
  };

  let { open = $bindable(false), title, children }: Props = $props();
  const id = $props.id();

  let dialog = $state<HTMLDialogElement>();
  let panel = $state<HTMLElement>();
  let previous: HTMLElement | null = null;
  /** Glisser vers le bas : décalage en pixels, départ et instant du dernier mouvement. */
  let drag = $state(0);
  let dragging = $state(false);
  let start = { y: 0, t: 0, lastY: 0, lastT: 0 };

  $effect(() => {
    if (open && dialog && !dialog.open) {
      previous = document.activeElement as HTMLElement | null;
      dialog.showModal();
    }
  });

  // Entrée depuis le bas (courbe « entrée », lente) ; sortie vers le bas, un cran plus courte.
  function slide(_node: Element, { out = false } = {}) {
    return {
      duration: duration(out ? 'base' : 'slow'),
      easing: easing(out ? 'exit' : 'enter'),
      css: (k: number, u: number) => `transform: translateY(${u * 100}%);`,
    };
  }
  function onOutroEnd() {
    dialog?.close();
    drag = 0;
    previous?.focus();
  }

  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    dragging = true;
    start = { y: e.clientY, t: e.timeStamp, lastY: e.clientY, lastT: e.timeStamp };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!dragging) return;
    const dy = e.clientY - start.y;
    // Vers le haut, la feuille résiste au lieu de s'arrêter net.
    drag = dy >= 0 ? dy : -Math.sqrt(-dy) * 2;
    start.lastY = e.clientY;
    start.lastT = e.timeStamp;
  }
  function up(e: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    const velocity = (e.clientY - start.y) / Math.max(1, e.timeStamp - start.t);
    // Un geste rapide suffit, même court ; sinon il faut dépasser le tiers de la hauteur.
    if (drag > (panel?.offsetHeight ?? 400) / 3 || (velocity > 0.11 && drag > 10)) open = false;
    else drag = 0;
  }
</script>

<dialog bind:this={dialog} class="chanui-sheet" aria-labelledby="{id}-title"
  oncancel={(e) => { e.preventDefault(); open = false; }}
  onclick={(e) => e.target === dialog && (open = false)}>
  {#if open}
    <div bind:this={panel} class="panel" class:dragging style:translate="0 {drag}px"
      in:slide|global out:slide|global={{ out: true }} onoutroend={onOutroEnd}>
      <div class="grab" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} role="presentation">
        <span class="handle" aria-hidden="true"></span>
        <h2 id="{id}-title">{title}</h2>
      </div>
      <div class="body">{@render children()}</div>
      <button type="button" class="sr" onclick={() => (open = false)}>{t('close')}</button>
    </div>
  {/if}
</dialog>

<style>
  .chanui-sheet {
    position: fixed;
    inset: auto 0 0 0;
    width: 100%;
    max-width: 640px;
    max-height: 90dvh;
    margin: 0 auto;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    overflow: visible;
  }
  .chanui-sheet::backdrop {
    background: var(--chanui-shadow-overlay);
    animation: chanui-backdrop-in var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  .panel {
    position: relative;
    display: flex;
    flex-direction: column;
    max-height: 90dvh;
    border-radius: var(--chanui-radius-sheet) var(--chanui-radius-sheet) 0 0;
    border: 1px solid var(--chanui-color-border);
    border-bottom: 0;
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
    /* Au lâcher, la feuille revient en place en douceur ; pendant le geste, elle suit le doigt sans retard. */
    transition: translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .panel.dragging {
    transition: none;
  }
  .grab {
    padding: 10px var(--chanui-space-24) 4px;
    touch-action: none;
    cursor: grab;
  }
  .handle {
    display: block;
    width: 40px;
    height: 5px;
    margin: 0 auto 14px;
    border-radius: 3px;
    background: var(--chanui-color-border-strong);
  }
  h2 {
    margin: 0;
    font: var(--chanui-typography-title3);
  }
  .body {
    overflow-y: auto;
    padding: var(--chanui-space-16) var(--chanui-space-24) calc(var(--chanui-space-24) + env(safe-area-inset-bottom));
  }
  /* Bouton fermer pour clavier et lecteurs d'écran ; visible quand il a le focus. */
  .sr {
    position: absolute;
    top: 12px;
    right: 16px;
    padding: 8px 14px;
    border: 0;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-active);
    color: var(--chanui-color-text);
    font: var(--chanui-typography-label);
    opacity: 0;
    pointer-events: none;
  }
  .sr:focus-visible {
    opacity: 1;
    pointer-events: auto;
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
</style>
