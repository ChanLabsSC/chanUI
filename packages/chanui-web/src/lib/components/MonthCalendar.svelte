<script lang="ts" module>
  import type { Tone } from '../toasts.svelte';
  import type { Day } from '../inputs';

  export type CalendarEvent = {
    id: string;
    day: Day;
    title: string;
    /** Second line in the list of the day: season, format, time… */
    detail?: string;
    tone?: Tone;
  };
</script>

<script lang="ts" generics="T extends CalendarEvent">
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { t } from '../i18n';
  import { addDays, addMonths, monthGrid, parseDay, toDay } from '../inputs';
  import Badge from './Badge.svelte';
  import Button from './Button.svelte';

  type Props = {
    /** Accessible name, e.g. “Releases”. */
    label: string;
    events: T[];
    /** Chosen day: its month is shown, and its events are listed under the grid. */
    day?: Day;
    today?: Day;
    /** Without it, the events are only text. */
    onselect?: (event: T) => void;
    /** Another month is shown, as “2026-12”: the moment to load its events. */
    onmonth?: (month: string) => void;
  };

  const now = new Date();
  const localToday = toDay(now.getFullYear(), now.getMonth(), now.getDate());
  let { label, events, today = localToday, day = $bindable(today), onselect, onmonth }: Props = $props();
  const id = $props.id();
  /** Events written in a cell before “+2”. */
  const SHOWN = 2;
  let grid: HTMLElement;

  const view = $derived(parseDay(day));
  const weeks = $derived(monthGrid(view.y, view.m));
  const on = (d: Day) => events.filter((e) => e.day === d);
  const fmt = (d: Day, options: Intl.DateTimeFormatOptions) => {
    const { y, m, d: n } = parseDay(d);
    return new Intl.DateTimeFormat(t('locale'), { ...options, timeZone: 'UTC' }).format(Date.UTC(y, m, n));
  };
  const long = (d: Day) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // Monday to Sunday: 2 November 2026 is a Monday.
  const weekdays = Array.from({ length: 7 }, (_, i) => toDay(2026, 10, 2 + i));
  const listed = $derived(on(day));

  function go(next: Day) {
    const changed = next.slice(0, 7) !== day.slice(0, 7);
    day = next;
    if (changed) onmonth?.(next.slice(0, 7));
  }
  function onkeydown(e: KeyboardEvent) {
    const weekday = (new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7;
    const next = {
      ArrowLeft: () => addDays(day, -1), ArrowRight: () => addDays(day, 1), ArrowUp: () => addDays(day, -7), ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -weekday), End: () => addDays(day, 6 - weekday), PageUp: () => addMonths(day, -1), PageDown: () => addMonths(day, 1),
    }[e.key];
    if (!next) return;
    e.preventDefault();
    go(next());
    queueMicrotask(() => grid.querySelector<HTMLElement>('[tabindex="0"]')?.focus());
  }
</script>

<section class="chanui-calendar" aria-label={label}>
  <div class="head">
    <span class="month" id="{id}-month" aria-live="polite">{fmt(day, { month: 'long', year: 'numeric' })}</span>
    <Button variant="secondary" size="s" onclick={() => go(today)}>{t('today')}</Button>
    <Button variant="ghost" icon={ChevronLeft} label={t('previousMonth')} onclick={() => go(addMonths(day, -1))} />
    <Button variant="ghost" icon={ChevronRight} label={t('nextMonth')} onclick={() => go(addMonths(day, 1))} />
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
  <table bind:this={grid} role="grid" aria-labelledby="{id}-month" {onkeydown}>
    <thead>
      <tr>{#each weekdays as w (w)}<th scope="col" abbr={fmt(w, { weekday: 'long' })}>{fmt(w, { weekday: 'short' })}</th>{/each}</tr>
    </thead>
    <tbody>
      {#each weeks as week, w (w)}
        <tr>
          {#each week as d, i (i)}
            {@const list = d ? on(d) : []}
            <td role="gridcell" class:chosen={d === day} class:out={!d} aria-selected={d ? d === day : undefined}>
              {#if d}
                <!-- Covers the whole cell. -->
                <button type="button" class="day" class:today={d === today} tabindex={d === day ? 0 : -1} aria-current={d === today ? 'date' : undefined}
                  aria-label="{long(d)}{list.length ? `, ${t('eventCount', { n: list.length })}` : ''}" onclick={() => go(d)}><span>{parseDay(d).d}</span></button>
                <!-- Shortcuts for the pointer: the keyboard and screen readers use the list under the grid. -->
                <div class="events" aria-hidden="true">
                  {#each list.slice(0, SHOWN) as event (event.id)}
                    <svelte:element this={onselect ? 'button' : 'span'} role={onselect ? 'button' : undefined} type={onselect ? 'button' : undefined} tabindex="-1"
                      class="event {event.tone ?? 'neutral'}" title={event.title} onclick={onselect && (() => onselect(event))}>{event.title}</svelte:element>
                  {/each}
                  {#if list.length > SHOWN}<span class="rest">+{list.length - SHOWN}</span>{/if}
                </div>
                <div class="dots" aria-hidden="true">{#each list.slice(0, 3) as event (event.id)}<span class={event.tone ?? 'neutral'}></span>{/each}</div>
              {/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
  <div class="agenda" role="group" aria-labelledby="{id}-day">
    <span class="title" id="{id}-day">{long(day)}</span>
    {#if listed.length}
      <ul>
        {#each listed as event (event.id)}
          <li>
            <svelte:element this={onselect ? 'button' : 'div'} role={onselect ? 'button' : undefined} type={onselect ? 'button' : undefined} class="line" onclick={onselect && (() => onselect(event))}>
              <span class="name">{event.title}</span>
              {#if event.detail}<Badge tone={event.tone ?? 'neutral'}>{event.detail}</Badge>{/if}
            </svelte:element>
          </li>
        {/each}
      </ul>
    {:else}
      <p>{t('noEvents')}</p>
    {/if}
  </div>
</section>

<style>
  .chanui-calendar {
    container-type: inline-size;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    overflow: hidden;
  }
  .head {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-4);
    padding: var(--chanui-space-12) var(--chanui-space-12) var(--chanui-space-12) 20px;
  }
  .month {
    flex: 1;
    font: var(--chanui-typography-title3);
  }
  .month::first-letter, .title::first-letter {
    text-transform: uppercase;
  }
  .month, .title {
    display: block;
  }
  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
  }
  th {
    padding: var(--chanui-space-8) 0;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chanui-color-text-muted);
  }
  td {
    position: relative;
    height: 112px;
    padding: 6px;
    border-top: 1px solid var(--chanui-color-border);
    vertical-align: top;
  }
  td + td {
    border-left: 1px solid var(--chanui-color-border);
  }
  .out {
    background: var(--chanui-color-sunken);
  }
  .chosen {
    background: var(--chanui-color-accent-soft);
  }
  .day {
    display: block;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-label);
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }
  .day::after {
    content: '';
    position: absolute;
    inset: 0;
  }
  .day span {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
  }
  .today span {
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  .day:focus-visible, .line:focus-visible {
    outline: none;
  }
  .day:focus-visible::after, button.line:focus-visible {
    box-shadow: inset 0 0 0 var(--chanui-size-focus-ring-width) var(--chanui-color-accent);
  }
  .events {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin-top: 4px;
  }
  .event {
    position: relative;
    z-index: 1;
    display: block;
    box-sizing: border-box;
    width: 100%;
    padding: 2px 8px;
    border: 0;
    border-radius: 6px;
    font: var(--chanui-typography-small);
    text-align: left;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  span.event {
    pointer-events: none;
  }
  button.event {
    cursor: pointer;
  }
  .rest {
    padding-left: 8px;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .neutral { background: var(--chanui-color-active); color: var(--chanui-color-text); }
  .accent { background: var(--chanui-color-accent-soft); color: var(--chanui-color-accent-text); }
  .success { background: var(--chanui-color-success-background); color: var(--chanui-color-success-text); }
  .info { background: var(--chanui-color-info-background); color: var(--chanui-color-info-text); }
  .warning { background: var(--chanui-color-warning-background); color: var(--chanui-color-warning-text); }
  .error { background: var(--chanui-color-error-background); color: var(--chanui-color-error-text); }
  /* The accent chip would melt into the chosen day. */
  .chosen .event.accent { background: var(--chanui-color-surface); }
  .dots {
    display: none;
  }
  .agenda {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-8);
    padding: var(--chanui-space-16) 20px;
    border-top: 1px solid var(--chanui-color-border);
  }
  .title {
    font: var(--chanui-typography-body-bold);
  }
  ul, p {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  p {
    padding: 10px 0;
    color: var(--chanui-color-text-muted);
  }
  .line {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    box-sizing: border-box;
    width: calc(100% + 2 * var(--chanui-space-12));
    min-height: var(--chanui-size-touch-min);
    margin: 0 calc(-1 * var(--chanui-space-12));
    padding: 6px var(--chanui-space-12);
    border: 0;
    border-radius: var(--chanui-radius-field);
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body);
    text-align: left;
  }
  button.line {
    cursor: pointer;
  }
  .name {
    flex: 1;
    min-width: 0;
  }
  @media (hover: hover) and (pointer: fine) {
    td:not(.chosen):has(.day:hover), button.line:hover {
      background: var(--chanui-color-sunken);
    }
  }
  /* Narrow: dots in the grid, titles in the list. */
  @container (max-width: 640px) {
    td {
      height: 56px;
      padding: 4px 0;
    }
    td + td {
      border-left: 0;
    }
    .day span {
      margin: 0 auto;
    }
    .day {
      width: 100%;
    }
    .events {
      display: none;
    }
    .dots {
      display: flex;
      justify-content: center;
      gap: 3px;
      margin-top: 4px;
    }
    .dots span {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }
  }
</style>
