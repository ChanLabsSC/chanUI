<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    /** Accessible name of the divider, e.g. “Width of the queue”. */
    label: string;
    first: Snippet;
    second: Snippet;
    /** Share of the first panel, in percent. */
    size?: number;
    min?: number;
    max?: number;
    /** `vertical`: one panel above the other; the component then needs a height. */
    orientation?: 'horizontal' | 'vertical';
    /** Called once the divider is released: the moment to save the size. */
    onchange?: (size: number) => void;
  };

  let { label, first, second, size = $bindable(50), min = 20, max = 80, orientation = 'horizontal', onchange }: Props = $props();
  // svelte-ignore state_referenced_locally
  const initial = size;
  const id = $props.id();
  let root: HTMLElement;
  let dragging = $state(false);
  const across = $derived(orientation === 'horizontal');
  const clamp = (v: number) => Math.min(max, Math.max(min, v));

  function set(v: number) {
    size = clamp(v);
    onchange?.(size);
  }
  function follow(e: PointerEvent) {
    if (!dragging) return;
    const box = root.getBoundingClientRect();
    size = clamp(((across ? e.clientX - box.left : e.clientY - box.top) / (across ? box.width : box.height)) * 100);
  }
  function release() {
    if (!dragging) return;
    dragging = false;
    onchange?.(size);
  }
  function onkeydown(e: KeyboardEvent) {
    const [less, more] = across ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    const next = { [less]: size - 5, [more]: size + 5, Home: min, End: max }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    set(next);
  }
</script>

<div bind:this={root} class="chanui-split {orientation}" class:dragging>
  <div class="pane" {id} style:flex-basis="{clamp(size)}%">{@render first()}</div>
  <!-- A focusable separator is a real control (ARIA “window splitter”). -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div class="divider" role="separator" tabindex="0" aria-label={label} aria-controls={id} aria-orientation={across ? 'vertical' : 'horizontal'}
    aria-valuenow={Math.round(clamp(size))} aria-valuemin={min} aria-valuemax={max} {onkeydown}
    onpointerdown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dragging = true; }}
    onpointermove={follow} onlostpointercapture={release} ondblclick={() => set(initial)}></div>
  <div class="pane rest">{@render second()}</div>
</div>

<style>
  .chanui-split {
    display: flex;
    height: 100%;
    min-width: 0;
  }
  .vertical {
    flex-direction: column;
  }
  .pane {
    flex: 0 1 auto;
    min-width: 0;
    min-height: 0;
    overflow: auto;
  }
  .rest {
    flex: 1 1 0;
  }
  .divider {
    position: relative;
    z-index: 1;
    flex: none;
    width: 1px;
    background: var(--chanui-color-border-strong);
    cursor: col-resize;
    touch-action: none;
    user-select: none;
  }
  .vertical > .divider {
    width: auto;
    height: 1px;
    cursor: row-resize;
  }
  /* Grab area around the 1 px line; wider for a finger. */
  .divider::before {
    content: '';
    position: absolute;
    inset: 0 -8px;
  }
  .vertical > .divider::before {
    inset: -8px 0;
  }
  /* Handle. */
  .divider::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 5px;
    height: 36px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-border-strong);
    translate: -50% -50%;
    transition: background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .vertical > .divider::after {
    width: 36px;
    height: 5px;
  }
  .dragging > .divider::after {
    background: var(--chanui-color-accent);
  }
  .dragging > .pane {
    pointer-events: none;
    user-select: none;
  }
  .divider:focus-visible {
    outline: none;
  }
  .divider:focus-visible::after {
    background: var(--chanui-color-accent);
    box-shadow: var(--chanui-focus-ring);
  }
  @media (hover: hover) and (pointer: fine) {
    .divider:hover::after {
      background: var(--chanui-color-accent);
    }
  }
  @media (pointer: coarse) {
    .divider::before { inset: 0 -22px; }
    .vertical > .divider::before { inset: -22px 0; }
  }
</style>
