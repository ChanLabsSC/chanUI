<script lang="ts">
  import { axisTicks } from '../data';
  import { t } from '../i18n';

  type Point = { label: string; value: number };
  type Props = {
    title: string;
    /** One series of values from 0 up, in reading order. */
    points: Point[];
    type?: 'bars' | 'line';
    format?: (value: number) => string;
    height?: string;
  };

  let { title, points, type = 'bars', format = (v) => v.toLocaleString(t('locale')), height = '220px' }: Props = $props();
  const ticks = $derived(axisTicks(Math.max(0, ...points.map((p) => p.value))));
  const top = $derived(ticks[ticks.length - 1]);
  const percent = (value: number) => (Math.max(0, value) / top) * 100;
  const middle = (i: number) => ((i + 0.5) / points.length) * 100;
  const path = $derived(points.map((p, i) => `${i ? 'L' : 'M'}${middle(i).toFixed(2)} ${(100 - percent(p.value)).toFixed(2)}`).join(' '));
  let width = $state(0);
  /** One label out of `every`, so they never overlap. */
  const every = $derived(Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(width / 56)))));
  let active = $state(-1);
  const current = $derived(points[active]);

  function onkeydown(e: KeyboardEvent) {
    const last = points.length - 1;
    const next = { ArrowRight: Math.min(last, active + 1), ArrowLeft: Math.max(0, active - 1), Home: 0, End: last, Escape: -1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    active = next;
  }
</script>

<figure class="chanui-chart">
  <figcaption>{title}</figcaption>
  <div class="frame" style:height aria-hidden="true">
    <div class="axis">{#each ticks as tick (tick)}<span style:bottom="{percent(tick)}%">{format(tick)}</span>{/each}</div>
    <!-- The same figures are in the table below for screen readers; arrows are for sighted keyboard users. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="plot" bind:clientWidth={width} onmouseleave={() => (active = -1)}>
      {#each ticks as tick (tick)}<span class="grid" class:base={tick === 0} style:bottom="{percent(tick)}%"></span>{/each}
      {#if type === 'line'}
        {#if points.length > 1}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <path class="area" d="{path} L{middle(points.length - 1)} 100 L{middle(0)} 100 Z" />
            <path class="line" d={path} />
          </svg>
        {/if}
        {#if current || points.length === 1}
          {@const i = current ? active : 0}
          {#if current}<span class="cross" style:left="{middle(i)}%"></span>{/if}
          <span class="dot" style:left="{middle(i)}%" style:bottom="{percent(points[i].value)}%"></span>
        {/if}
      {/if}
      <div class="columns">
        {#each points as point, i (i)}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div class="column" onpointerenter={() => (active = i)} onpointerdown={() => (active = i)}>
            {#if type === 'bars'}<span class="bar" class:dim={current && i !== active} style:height="{percent(point.value)}%"></span>{/if}
            {#if i % every === 0}<span class="name">{point.label}</span>{/if}
          </div>
        {/each}
      </div>
      {#if current}
        <span class="tip" style:left="clamp(48px, {middle(active)}%, calc(100% - 48px))" style:bottom="calc({percent(current.value)}% + 12px)">
          <strong>{format(current.value)}</strong>{current.label}
        </span>
      {/if}
    </div>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div class="keys" tabindex="0" role="group" aria-label={title} {onkeydown} onblur={() => (active = -1)}>
    <span class="chanui-sr-only" aria-live="polite">{current ? `${current.label}: ${format(current.value)}` : ''}</span>
    <table class="chanui-sr-only">
      <caption>{title}</caption>
      <tbody>{#each points as point, i (i)}<tr><th scope="row">{point.label}</th><td>{format(point.value)}</td></tr>{/each}</tbody>
    </table>
  </div>
</figure>

<style>
  .chanui-chart {
    position: relative;
    margin: 0;
    padding: 20px;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
  }
  figcaption {
    margin-bottom: var(--chanui-space-24);
    font: var(--chanui-typography-body-bold);
  }
  .frame {
    display: flex;
    gap: var(--chanui-space-12);
    margin-bottom: 26px;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
    font-variant-numeric: tabular-nums;
  }
  .axis {
    position: relative;
    flex: none;
    /* The marks are positioned: this invisible copy of the widest one gives the width. */
    display: grid;
    height: 100%;
  }
  .axis span {
    grid-area: 1 / 1;
    position: relative;
    align-self: end;
    translate: 0 50%;
    text-align: right;
  }
  .plot {
    position: relative;
    flex: 1;
    min-width: 0;
  }
  .grid {
    position: absolute;
    left: 0;
    right: 0;
    height: 1px;
    background: var(--chanui-color-border);
  }
  .base {
    background: var(--chanui-color-border-strong);
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .line {
    fill: none;
    stroke: var(--chanui-color-accent);
    stroke-width: 2;
    stroke-linejoin: round;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .area {
    fill: var(--chanui-color-accent-soft);
    opacity: 0.5;
  }
  .columns {
    position: absolute;
    inset: 0;
    display: flex;
  }
  .column {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  .bar {
    width: min(calc(100% - 2px), 24px);
    border-radius: 4px 4px 0 0;
    background: var(--chanui-color-accent);
    transition: background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .dim {
    background: color-mix(in srgb, var(--chanui-color-accent) 45%, var(--chanui-color-surface));
  }
  .name {
    position: absolute;
    top: calc(100% + 6px);
    white-space: nowrap;
  }
  .cross {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--chanui-color-border-strong);
  }
  .dot {
    position: absolute;
    width: 10px;
    height: 10px;
    border: 2px solid var(--chanui-color-surface);
    border-radius: 50%;
    background: var(--chanui-color-accent);
    translate: -50% 50%;
  }
  .tip {
    position: absolute;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 6px 12px;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-field);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
    white-space: nowrap;
    translate: -50% 0;
    pointer-events: none;
  }
  .tip strong {
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body-bold);
  }
  /* Takes the focus for the whole card without covering the mouse targets. */
  .keys {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
  }
  .keys:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
</style>
