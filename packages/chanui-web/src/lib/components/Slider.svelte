<script lang="ts">
  import { snap } from '../inputs';

  type Props = {
    label: string;
    min?: number;
    max?: number;
    step?: number;
    /** Valeur (curseur simple). */
    value?: number;
    /** Plage [bas, haut] : deux poignées. Prend le pas sur `value`. */
    range?: [number, number];
    /** Repères visibles à chaque palier. */
    ticks?: boolean;
    /** Texte de la valeur, ex. (v) => `${v} %`. */
    format?: (v: number) => string;
    disabled?: boolean;
  };

  let {
    label, min = 0, max = 100, step = 1, value = $bindable(0), range = $bindable(), ticks = false,
    format = (v) => String(v), disabled = false,
  }: Props = $props();
  const id = $props.id();

  let track: HTMLElement;
  let dragging = $state<0 | 1>();
  const values = $derived(range ? range : [value]);
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const tickCount = $derived(ticks ? Math.round((max - min) / step) + 1 : 0);
  const names = $derived(range ? [`${label} (min)`, `${label} (max)`] : [label]);

  function set(i: 0 | 1, v: number) {
    const s = snap(v, min, max, step);
    if (!range) value = s;
    // Les deux poignées ne se croisent pas.
    else range = i === 0 ? [Math.min(s, range[1]), range[1]] : [range[0], Math.max(s, range[0])];
  }
  function at(e: PointerEvent) {
    const r = track.getBoundingClientRect();
    return min + ((e.clientX - r.left) / r.width) * (max - min);
  }
  function down(e: PointerEvent) {
    if (disabled || e.button !== 0) return;
    const v = at(e);
    // Poignée la plus proche ; à égalité (poignées confondues), celle du côté du clic.
    dragging = range && (v > range[1] || Math.abs(v - range[1]) < Math.abs(v - range[0])) ? 1 : 0;
    track.setPointerCapture(e.pointerId);
    set(dragging, v);
    track.querySelectorAll<HTMLElement>('[role="slider"]')[dragging]?.focus();
    e.preventDefault();
  }
  function key(e: KeyboardEvent, i: 0 | 1) {
    const big = Math.max(step, snap((max - min) / 10, 0, max - min, step));
    const v = values[i];
    const moves: Record<string, number> = {
      ArrowRight: v + step, ArrowUp: v + step, ArrowLeft: v - step, ArrowDown: v - step,
      PageUp: v + big, PageDown: v - big, Home: min, End: max,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    set(i, moves[e.key]);
  }
</script>

<div class="chanui-slider" class:disabled>
  <div class="head">
    <span class="label" id="{id}-label">{label}</span>
    <output class="out" aria-hidden="true">{values.map(format).join(' – ')}</output>
  </div>
  <!-- Piste cliquable à la souris ou au doigt ; au clavier, chaque poignée est un vrai curseur (role slider). -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div bind:this={track} class="track" onpointerdown={down}
    onpointermove={(e) => dragging !== undefined && set(dragging, at(e))}
    onpointerup={() => (dragging = undefined)} onpointercancel={() => (dragging = undefined)}>
    <div class="rail"></div>
    <div class="fill" style:left="{range ? pct(values[0]) : 0}%" style:right="{100 - pct(values.at(-1)!)}%"></div>
    {#each Array(tickCount) as _, k (k)}
      {@const tv = min + k * step}
      <span class="tick" class:on={tv >= (range ? values[0] : min) && tv <= values.at(-1)!} style:left="{pct(tv)}%"></span>
    {/each}
    {#each values as v, i (i)}
      <div class="thumb" class:active={dragging === i} role="slider" tabindex={disabled ? -1 : 0} style:left="{pct(v)}%"
        aria-label={names[i]} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-valuetext={format(v)}
        aria-disabled={disabled || undefined} onkeydown={(e) => !disabled && key(e, i as 0 | 1)}></div>
    {/each}
  </div>
</div>

<style>
  .chanui-slider {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 200px;
  }
  .head {
    display: flex;
    justify-content: space-between;
    gap: var(--chanui-space-12);
    font: var(--chanui-typography-label);
  }
  .out {
    font: var(--chanui-typography-mono);
    font-size: 13px;
    color: var(--chanui-color-text-muted);
    font-variant-numeric: tabular-nums;
  }
  /* Zone de prise de 44 px pour une piste de 6 px. */
  .track {
    position: relative;
    height: var(--chanui-size-touch-min);
    margin: 0 11px;
    touch-action: none;
    cursor: pointer;
  }
  .rail, .fill {
    position: absolute;
    top: 50%;
    height: 6px;
    translate: 0 -50%;
    border-radius: var(--chanui-radius-pill);
  }
  .rail {
    left: -11px;
    right: -11px;
    background: var(--chanui-color-active);
  }
  .fill {
    background: var(--chanui-color-accent);
  }
  .tick {
    position: absolute;
    top: 50%;
    width: 4px;
    height: 4px;
    translate: -50% -50%;
    border-radius: 50%;
    background: var(--chanui-color-border-strong);
  }
  .tick.on {
    background: var(--chanui-color-on-accent);
    opacity: 0.7;
  }
  .thumb {
    position: absolute;
    top: 50%;
    width: 22px;
    height: 22px;
    translate: -50% -50%;
    box-sizing: border-box;
    border: 3px solid var(--chanui-color-accent);
    border-radius: 50%;
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-card);
    transition: scale var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
    outline: none;
  }
  .thumb.active {
    scale: 1.15;
  }
  .thumb:focus-visible {
    box-shadow: var(--chanui-focus-ring);
  }
  .disabled {
    opacity: 0.5;
  }
  .disabled .track {
    cursor: not-allowed;
  }
</style>
