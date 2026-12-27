<script lang="ts">
  import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from '@lucide/svelte';
  import { t } from '../i18n';
  import { enter, exit } from '../motion';
  import Button from './Button.svelte';

  type Picture = { src: string; alt: string; caption?: string };
  type Props = { open?: boolean; images: Picture[]; index?: number };

  let { open = $bindable(false), images, index = $bindable(0) }: Props = $props();
  const MAX = 5;
  let dialog = $state<HTMLDialogElement>();
  let stage = $state<HTMLElement>();
  let image = $state<HTMLImageElement>();
  let previous: HTMLElement | null = null;
  let zoom = $state(1);
  let pan = $state({ x: 0, y: 0 });
  let dragging = $state(false);
  const current = $derived(images[index]);
  /** Fingers or mouse on the picture. */
  const pointers = new Map<number, { x: number; y: number }>();
  let swipe = 0;
  let moved = false;

  $effect(() => {
    if (open && dialog && !dialog.open) {
      previous = document.activeElement as HTMLElement | null;
      reset();
      dialog.showModal();
    }
  });

  // A button that just got disabled would keep the focus without answering the keys.
  $effect(() => {
    index;
    zoom;
    const active = document.activeElement;
    if (dialog?.open && (!dialog.contains(active) || active?.matches(':disabled'))) dialog.focus();
  });

  function reset() {
    zoom = 1;
    pan = { x: 0, y: 0 };
    pointers.clear();
    dragging = false;
  }
  function go(step: 1 | -1) {
    const next = index + step;
    if (next < 0 || next >= images.length) return;
    index = next;
    reset();
  }
  /** Keeps the picture from leaving the screen. */
  function hold(x: number, y: number) {
    if (!image || !stage) return;
    const maxX = Math.max(0, (image.offsetWidth * zoom - stage.clientWidth) / 2);
    const maxY = Math.max(0, (image.offsetHeight * zoom - stage.clientHeight) / 2);
    pan = { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
  }
  /** Zooms while the point under the cursor stays in place. */
  function zoomTo(value: number, at?: { x: number; y: number }) {
    const next = Math.min(MAX, Math.max(1, value));
    const r = stage!.getBoundingClientRect();
    const cx = at ? at.x - r.left - r.width / 2 : 0;
    const cy = at ? at.y - r.top - r.height / 2 : 0;
    const k = next / zoom;
    zoom = next;
    hold(cx - (cx - pan.x) * k, cy - (cy - pan.y) * k);
  }

  function onKey(e: KeyboardEvent) {
    const nudge = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (nudge && zoom > 1) hold(pan.x + nudge[0], pan.y + nudge[1]);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === '+' || e.key === '=') zoomTo(zoom * 1.5);
    else if (e.key === '-') zoomTo(zoom / 1.5);
    else if (e.key === '0') reset();
    else return;
    e.preventDefault();
  }

  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    stage!.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragging = true;
    if (pointers.size === 1) {
      swipe = 0;
      moved = false;
    }
  }
  function move(e: PointerEvent) {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const spread = (p: { x: number; y: number }) => Math.max(1, Math.hypot(p.x - other.x, p.y - other.y));
      zoomTo((zoom * spread(now)) / spread(last), { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 });
      moved = true;
    } else if (zoom > 1) hold(pan.x + now.x - last.x, pan.y + now.y - last.y);
    else swipe += now.x - last.x;
    if (Math.abs(now.x - last.x) + Math.abs(now.y - last.y) > 2) moved = true;
    pointers.set(e.pointerId, now);
  }
  function up(e: PointerEvent) {
    if (!pointers.delete(e.pointerId) || pointers.size) return;
    dragging = false;
    if (zoom === 1 && Math.abs(swipe) > 60) go(swipe < 0 ? 1 : -1);
    // A click beside the picture closes. The capture sends every event to the stage: compare positions.
    else if (!moved && e.type === 'pointerup' && image) {
      const r = image.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) open = false;
    }
    swipe = 0;
  }
  // Registered by hand: Svelte's wheel handlers are passive and could not stop the page from zooming.
  function wheel(node: HTMLElement) {
    const on = (e: WheelEvent) => {
      e.preventDefault();
      zoomTo(zoom * Math.exp(-e.deltaY / 400), { x: e.clientX, y: e.clientY });
    };
    node.addEventListener('wheel', on, { passive: false });
    return { destroy: () => node.removeEventListener('wheel', on) };
  }
</script>

<dialog bind:this={dialog} class="chanui-lightbox" tabindex="-1" aria-label={current?.alt} oncancel={(e) => { e.preventDefault(); open = false; }} onkeydown={onKey}>
  {#if open && current}
    <div class="frame" in:enter|global={{ scale: 0.98 }} out:exit|global={{ scale: 0.98 }} onoutroend={() => { dialog?.close(); previous?.focus(); }}>
      <div class="tools">
        <span class="count" role="status">{images.length > 1 ? t('imageOf', { n: index + 1, total: images.length }) : ''}</span>
        <Button variant="ghost" icon={ZoomOut} label={t('zoomOut')} disabled={zoom <= 1} onclick={() => zoomTo(zoom / 1.5)} />
        <Button variant="ghost" icon={ZoomIn} label={t('zoomIn')} disabled={zoom >= MAX} onclick={() => zoomTo(zoom * 1.5)} />
        <Button variant="ghost" icon={X} label={t('close')} onclick={() => (open = false)} />
      </div>
      <!-- Pointer shortcuts: every action also has a button and a key. -->
      <div bind:this={stage} class="stage" class:zoomed={zoom > 1} class:dragging role="presentation" use:wheel
        onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}
        ondblclick={(e) => (zoom > 1 ? reset() : zoomTo(2.5, { x: e.clientX, y: e.clientY }))}>
        {#key current.src}
          <img bind:this={image} src={current.src} alt={current.alt} draggable="false" style:translate="{pan.x}px {pan.y}px" style:scale={zoom} />
        {/key}
      </div>
      {#if images.length > 1}
        <span class="nav left"><Button variant="secondary" icon={ChevronLeft} label={t('previousImage')} disabled={index === 0} onclick={() => go(-1)} /></span>
        <span class="nav right"><Button variant="secondary" icon={ChevronRight} label={t('nextImage')} disabled={index === images.length - 1} onclick={() => go(1)} /></span>
      {/if}
      {#if current.caption}<p>{current.caption}</p>{/if}
    </div>
  {/if}
</dialog>

<style>
  .chanui-lightbox {
    width: 100vw;
    height: 100dvh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    overflow: hidden;
  }
  .chanui-lightbox:focus {
    outline: none;
  }
  .chanui-lightbox::backdrop {
    background: var(--chanui-shadow-overlay);
  }
  .frame {
    position: relative;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    height: 100%;
    padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom);
    background: var(--chanui-color-background);
  }
  .tools {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-4);
    padding: var(--chanui-space-8) var(--chanui-space-16);
  }
  .count {
    flex: 1;
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
  .stage {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    touch-action: none;
    cursor: zoom-in;
  }
  .zoomed { cursor: grab; }
  .zoomed.dragging { cursor: grabbing; }
  img {
    max-width: 100%;
    max-height: 100%;
    user-select: none;
    transition:
      scale var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      translate var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .dragging img { transition: none; }
  .nav {
    position: absolute;
    top: 50%;
    translate: 0 -50%;
  }
  .left { left: var(--chanui-space-16); }
  .right { right: var(--chanui-space-16); }
  p {
    margin: 0;
    padding: var(--chanui-space-12) var(--chanui-space-24) var(--chanui-space-16);
    text-align: center;
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
</style>
