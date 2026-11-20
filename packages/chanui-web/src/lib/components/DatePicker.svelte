<script lang="ts">
  import { Calendar, ChevronLeft, ChevronRight, CircleX } from '@lucide/svelte';
  import { t } from '../i18n';
  import { enter, exit } from '../motion';
  import { addDays, addMonths, monthGrid, parseDay, toDay, type Day } from '../inputs';

  type Props = {
    label: string;
    /** Jour choisi (mode simple). */
    value?: Day;
    /** Plage choisie (mode plage) : [début, fin]. */
    range?: [Day, Day] | [];
    mode?: 'day' | 'range';
    help?: string;
    error?: string;
    disabled?: boolean;
    /** Jour mis en avant comme « aujourd'hui » (par défaut, la date du jour). */
    today?: Day;
  };

  let {
    label, value = $bindable(), range = $bindable([]), mode = 'day', help, error, disabled = false,
    today = new Date().toISOString().slice(0, 10),
  }: Props = $props();
  const id = $props.id();

  let open = $state(false);
  // Remplacé à l'ouverture par le jour choisi ou aujourd'hui.
  let focusDay = $state<Day>(new Date().toISOString().slice(0, 10));
  /** Début de plage en attente de sa fin. */
  let pending = $state<Day>();
  let hovered = $state<Day>();
  let trigger: HTMLButtonElement;
  let grid = $state<HTMLElement>();

  const locale = t('locale');
  const fmt = (d: Day, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...opts }).format(new Date(d + 'T00:00:00Z'));
  const short = (d: Day) => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' });
  const shown = $derived(
    mode === 'range'
      ? range.length === 2 ? `${short(range[0])} → ${short(range[1])}` : ''
      : value ? short(value) : '',
  );
  const view = $derived(parseDay(focusDay));
  const weeks = $derived(monthGrid(view.y, view.m));
  const monthTitle = $derived(fmt(toDay(view.y, view.m, 1), { month: 'long', year: 'numeric' }));
  // Lundi à dimanche : le 2 novembre 2026 est un lundi.
  const weekdays = Array.from({ length: 7 }, (_, i) => toDay(2026, 10, 2 + i));

  function inRange(d: Day) {
    const [a, b] = pending ? [pending, hovered ?? pending].sort() : range;
    return !!a && !!b && d >= a && d <= b;
  }
  const isEdge = (d: Day) => (pending ? d === pending : range.includes(d as never));

  async function show() {
    if (disabled) return;
    focusDay = (mode === 'range' ? range[0] : value) ?? today;
    pending = undefined;
    open = true;
    await Promise.resolve();
    focusCell();
  }
  function close(returnFocus = true) {
    open = false;
    pending = undefined;
    if (returnFocus) trigger.focus();
  }
  function focusCell() {
    queueMicrotask(() => grid?.querySelector<HTMLElement>(`[data-day="${focusDay}"]`)?.focus());
  }
  function choose(d: Day) {
    if (mode === 'day') {
      value = d;
      return close();
    }
    if (!pending) {
      pending = d;
      return;
    }
    range = [pending, d].sort() as [Day, Day];
    close();
  }
  function go(d: Day) {
    focusDay = d;
    focusCell();
  }

  function onGridKey(e: KeyboardEvent) {
    const weekday = (new Date(focusDay + 'T00:00:00Z').getUTCDay() + 6) % 7;
    const moves: Record<string, () => Day> = {
      ArrowLeft: () => addDays(focusDay, -1),
      ArrowRight: () => addDays(focusDay, 1),
      ArrowUp: () => addDays(focusDay, -7),
      ArrowDown: () => addDays(focusDay, 7),
      Home: () => addDays(focusDay, -weekday),
      End: () => addDays(focusDay, 6 - weekday),
      PageUp: () => addMonths(focusDay, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focusDay, e.shiftKey ? 12 : 1),
    };
    if (moves[e.key]) {
      go(moves[e.key]());
      if (pending) hovered = focusDay;
    } else if (e.key === 'Enter' || e.key === ' ') choose(focusDay);
    else if (e.key === 'Escape') close();
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onpointerdown={(e) => open && !trigger.parentElement?.contains(e.target as Node) && close(false)} />

<div class="chanui-field">
  <span class="chanui-field-label" id="{id}-label">{label}</span>
  <div class="chanui-field-box">
    <button bind:this={trigger} type="button" class="chanui-control trigger" {disabled} aria-haspopup="dialog" aria-expanded={open}
      aria-labelledby="{id}-label {id}-value"
      aria-describedby={[error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined}
      onclick={() => (open ? close() : show())}>
      <span id="{id}-value" class:placeholder={!shown}>{shown || t(mode === 'range' ? 'pickRange' : 'pickDay')}</span>
    </button>
    <span class="chanui-field-icon" style="right: 14px"><Calendar size={18} aria-hidden="true" /></span>
    {#if open}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div class="popover" role="dialog" aria-modal="false" aria-label={label} tabindex="-1"
        onkeydown={(e) => e.key === 'Escape' && (e.preventDefault(), close())} in:enter={{ y: -4 }} out:exit={{ y: -4 }}>
        <div class="head">
          <button type="button" class="nav" aria-label={t('previousMonth')} onclick={() => go(addMonths(focusDay, -1))}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <span class="month" aria-live="polite">{monthTitle}</span>
          <button type="button" class="nav" aria-label={t('nextMonth')} onclick={() => go(addMonths(focusDay, 1))}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
        <table bind:this={grid} role="grid" aria-label={monthTitle} onkeydown={onGridKey}>
          <thead>
            <tr>
              {#each weekdays as w (w)}
                <th scope="col" abbr={fmt(w, { weekday: 'long' })}>{fmt(w, { weekday: 'narrow' })}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each weeks as week, wi (wi)}
              <tr>
                {#each week as d, di (di)}
                  <td role="gridcell" aria-selected={d ? isEdge(d) || (mode === 'day' && d === value) : undefined}>
                    {#if d}
                      <button type="button" data-day={d} tabindex={d === focusDay ? 0 : -1} class:today={d === today}
                        class:edge={isEdge(d) || (mode === 'day' && d === value)} class:between={mode === 'range' && inRange(d)}
                        aria-label={fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                        aria-current={d === today ? 'date' : undefined}
                        onclick={() => { focusDay = d; choose(d); }} onpointerenter={() => pending && (hovered = d)}>
                        {parseDay(d).d}
                      </button>
                    {/if}
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
        {#if mode === 'range'}
          <p class="hint" aria-live="polite">{pending ? t('pickRangeEnd') : t('pickRangeStart')}</p>
        {/if}
      </div>
    {/if}
  </div>
  {#if error}
    <span class="chanui-field-error" id="{id}-error"><CircleX size={16} aria-hidden="true" />{error}</span>
  {/if}
  {#if help}
    <span class="chanui-field-help" id="{id}-help">{help}</span>
  {/if}
</div>

<style>
  .trigger {
    display: flex;
    align-items: center;
    padding-right: 44px;
    text-align: left;
    cursor: pointer;
  }
  .trigger[aria-expanded='true'] {
    border-color: var(--chanui-color-accent);
  }
  .placeholder {
    color: var(--chanui-color-text-muted);
  }
  .popover {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 800;
    padding: var(--chanui-space-12);
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--chanui-space-8);
  }
  .month {
    font: var(--chanui-typography-body-bold);
    text-transform: capitalize;
  }
  .nav {
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--chanui-size-touch-min);
    height: var(--chanui-size-touch-min);
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--chanui-color-text);
    cursor: pointer;
  }
  table {
    border-collapse: collapse;
  }
  th {
    height: 32px;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chanui-color-text-muted);
    text-transform: uppercase;
  }
  td {
    padding: 0;
  }
  td button {
    width: var(--chanui-size-calendar-cell);
    height: var(--chanui-size-calendar-cell);
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-label);
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  /* Les jours entre les deux bornes forment une bande continue. */
  td button.between {
    border-radius: 0;
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
  }
  td button.today {
    box-shadow: inset 0 0 0 1px var(--chanui-color-border-strong);
    font-weight: var(--chanui-font-weight-bold);
  }
  td button.edge {
    border-radius: 50%;
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  @media (hover: hover) and (pointer: fine) {
    .nav:hover, td button:not(.edge):not(.between):hover {
      background: var(--chanui-color-active);
    }
  }
  td button:focus-visible, .nav:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  /* Dans la bande, l'anneau garde des coins arrondis. */
  td button.between:focus-visible {
    border-radius: 12px;
  }
  .hint {
    margin: var(--chanui-space-8) 0 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
    text-align: center;
  }
</style>
