<script lang="ts">
  import { t } from '../i18n';
  import { heatWeeks } from '../data';
  import { parseDay, type Day } from '../inputs';

  type Props = {
    title: string;
    /** Value of each day, e.g. `{ '2026-12-28': 3 }`; a missing day counts as 0. */
    values: Record<Day, number>;
    /** Last day shown. */
    end: Day;
    weeks?: number;
    format?: (value: number) => string;
  };

  let { title, values, end, weeks = 53, format = (v) => v.toLocaleString(t('locale')) }: Props = $props();
  const grid = $derived(heatWeeks(values, end, weeks));
  const days = $derived(grid.flat());
  const date = (day: Day, options: Intl.DateTimeFormatOptions) => {
    const { y, m, d } = parseDay(day);
    return new Intl.DateTimeFormat(t('locale'), { ...options, timeZone: 'UTC' }).format(Date.UTC(y, m, d));
  };
  const full = (day: Day) => date(day, { day: 'numeric', month: 'long', year: 'numeric' });
  /** Months at the top: on the first week that starts in them, except a month cut to under two weeks by the left edge. */
  const months = $derived(grid.map((week, w) => {
    const month = week[0].day.slice(0, 7);
    if (w ? grid[w - 1][0].day.slice(0, 7) === month : grid[2]?.[0].day.slice(0, 7) !== month) return '';
    return date(week[0].day, { month: 'short' });
  }));
  let active = $state(-1);
  let keyboard = $state(false);
  const current = $derived(days[active]);
  let plot: HTMLElement;

  // Narrow screens scroll sideways: the latest days matter most.
  $effect(() => {
    grid.length;
    plot.scrollLeft = plot.scrollWidth;
  });
  $effect(() => {
    if (keyboard && active >= 0) plot.querySelector(`[data-day="${active}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });

  function onkeydown(e: KeyboardEvent) {
    const last = days.length - 1;
    const from = active < 0 ? last + 1 : active;
    const next = { ArrowUp: from - 1, ArrowDown: from + 1, ArrowLeft: from - 7, ArrowRight: from + 7, Home: 0, End: last, Escape: -1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    keyboard = true;
    active = next < 0 && e.key !== 'Escape' ? 0 : Math.min(last, next);
  }
</script>

<figure class="chanui-heatmap">
  <figcaption>{title}</figcaption>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div bind:this={plot} class="scroll" role="group" aria-label={title} tabindex="0" {onkeydown}
    onblur={() => (active = -1)} onpointerleave={() => (active = -1)}>
    <div class="weeks" aria-hidden="true">
      {#each grid as week, w (week[0].day)}
        <div class="week">
          <span class="month">{months[w]}</span>
          {#each week as cell, d (cell.day)}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <span class="cell l{cell.level}" class:active={active === w * 7 + d} data-day={w * 7 + d}
              onpointerenter={() => { keyboard = false; active = w * 7 + d; }}></span>
          {/each}
        </div>
      {/each}
    </div>
    <table class="chanui-sr-only">
      <caption>{title}</caption>
      <tbody>{#each days.filter((x) => x.value) as x (x.day)}<tr><th scope="row">{full(x.day)}</th><td>{format(x.value)}</td></tr>{/each}</tbody>
    </table>
  </div>
  <div class="foot">
    <span class="now" aria-live={keyboard ? 'polite' : 'off'}>{current ? `${full(current.day)}: ${format(current.value)}` : ''}</span>
    <span class="legend" aria-hidden="true">{t('heatLess')}{#each [0, 1, 2, 3, 4] as l (l)}<span class="cell l{l}"></span>{/each}{t('heatMore')}</span>
  </div>
</figure>

<style>
  .chanui-heatmap {
    margin: 0;
    padding: 20px;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
  }
  figcaption {
    margin-bottom: var(--chanui-space-12);
    font: var(--chanui-typography-body-bold);
  }
  .scroll {
    position: relative;
    padding: 4px;
    margin: -4px;
    border-radius: var(--chanui-radius-field);
    overflow-x: auto;
    scrollbar-width: none;
  }
  .scroll:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 var(--chanui-size-focus-ring-width) var(--chanui-color-accent);
  }
  .weeks {
    display: flex;
    min-width: max-content;
  }
  .week {
    flex: 1 0 14px;
    max-width: 20px;
  }
  .month {
    display: block;
    width: 0;
    height: 20px;
    overflow: visible;
    white-space: nowrap;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .cell {
    display: block;
    box-sizing: border-box;
    aspect-ratio: 1;
    /* The gap belongs to the square, so the pointer never falls between two days. */
    border: 1.5px solid var(--chanui-color-surface);
    border-radius: 5px;
    background: var(--chanui-color-active);
  }
  .l1 { background: color-mix(in srgb, var(--chanui-color-accent) 30%, var(--chanui-color-surface)); }
  .l2 { background: color-mix(in srgb, var(--chanui-color-accent) 52%, var(--chanui-color-surface)); }
  .l3 { background: color-mix(in srgb, var(--chanui-color-accent) 76%, var(--chanui-color-surface)); }
  .l4 { background: var(--chanui-color-accent); }
  .active {
    border-color: var(--chanui-color-text);
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--chanui-space-4) var(--chanui-space-16);
    min-height: 1.4em;
    margin-top: var(--chanui-space-12);
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .now {
    color: var(--chanui-color-text);
  }
  .legend {
    display: flex;
    align-items: center;
    margin-left: auto;
  }
  .legend .cell { width: 15px; }
  .legend .cell:first-of-type { margin-left: 6px; }
  .legend .cell:last-of-type { margin-right: 6px; }
</style>
