<script lang="ts" generics="T extends Record<string, unknown>">
  import type { Snippet } from 'svelte';
  import { ArrowDown, ArrowUp, ChevronsUpDown, X } from '@lucide/svelte';
  import { t } from '../i18n';
  import { sortRows } from '../data';
  import Button from './Button.svelte';

  type Column = {
    key: string;
    label: string;
    align?: 'start' | 'end';
    muted?: boolean;
    /** The header sorts the rows. */
    sortable?: boolean;
    /** Value used to sort, when the shown text does not sort well (“2 h ago”). */
    sortValue?: (row: T) => unknown;
  };
  type Key = string | number;
  type Props = {
    /** Légende lue par les lecteurs d'écran (et affichée si `showCaption`). */
    caption: string;
    showCaption?: boolean;
    columns: Column[];
    rows: T[];
    key: (row: T) => Key;
    /** Rendu personnalisé d'une cellule ; sinon la valeur brute. */
    cell?: Snippet<[T, Column]>;
    sort?: { key: string; descending: boolean };
    /** Adds a checkbox to each row. */
    selectable?: boolean;
    /** Keys of the checked rows. */
    selected?: Key[];
    /** Buttons shown while rows are checked; receives their keys. */
    actions?: Snippet<[Key[]]>;
  };

  let {
    caption, showCaption = false, columns, rows, key, cell, sort = $bindable(), selectable = false, selected = $bindable([]), actions,
  }: Props = $props();

  const shown = $derived.by(() => {
    const column = columns.find((c) => c.key === sort?.key);
    return column ? sortRows(rows, column.sortValue ?? ((row) => row[column.key]), sort?.descending, t('locale')) : rows;
  });
  // A checked row that left the table (deleted, filtered out) no longer counts.
  const checked = $derived(shown.map(key).filter((k) => selected.includes(k)));

  function sortBy(column: string) {
    sort = { key: column, descending: sort?.key === column && !sort.descending };
  }
  function check(k: Key, on: boolean) {
    selected = on ? [...checked, k] : checked.filter((x) => x !== k);
  }
</script>

<div class="chanui-table">
  {#if selectable && checked.length}
    <div class="bulk" role="group" aria-label={t('selectedCount', { n: checked.length })}>
      <Button variant="ghost" size="s" icon={X} label={t('clearSelection')} onclick={() => (selected = [])} />
      <span class="count">{t('selectedCount', { n: checked.length })}</span>
      {@render actions?.(checked)}
    </div>
  {/if}
  <div class="scroll">
    <table>
      <caption class:chanui-sr-only={!showCaption}>{caption}</caption>
      <thead>
        <tr>
          {#if selectable}
            <td class="check">
              <label><input type="checkbox" aria-label={t('selectAll')} checked={shown.length > 0 && checked.length === shown.length}
                indeterminate={checked.length > 0 && checked.length < shown.length}
                onchange={(e) => (selected = e.currentTarget.checked ? shown.map(key) : [])} /></label>
            </td>
          {/if}
          {#each columns as col (col.key)}
            {@const on = sort?.key === col.key}
            <th scope="col" class={col.align} aria-sort={!col.sortable ? undefined : !on ? 'none' : sort?.descending ? 'descending' : 'ascending'}>
              {#if col.sortable}
                {@const Icon = !on ? ChevronsUpDown : sort?.descending ? ArrowDown : ArrowUp}
                <button type="button" class:on onclick={() => sortBy(col.key)}>{col.label}<Icon size={14} aria-hidden="true" /></button>
              {:else}{col.label}{/if}
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each shown as row, r (key(row))}
          {@const k = key(row)}
          <tr class:selected={selectable && selected.includes(k)}>
            {#if selectable}
              <td class="check">
                <label><input type="checkbox" aria-label={t('selectRow', { name: String(row[columns[0].key] ?? r + 1) })} checked={selected.includes(k)}
                  onchange={(e) => check(k, e.currentTarget.checked)} /></label>
              </td>
            {/if}
            {#each columns as col, i (col.key)}
              <svelte:element this={i === 0 ? 'th' : 'td'} scope={i === 0 ? 'row' : undefined} class={col.align} class:muted={col.muted}>
                {#if cell}{@render cell(row, col)}{:else}{row[col.key]}{/if}
              </svelte:element>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>

<style>
  .chanui-table {
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    overflow: hidden;
  }
  .scroll {
    overflow-x: auto;
  }
  .bulk {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--chanui-space-8);
    padding: var(--chanui-space-8) 12px;
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
  }
  .count {
    flex: 1;
    font: var(--chanui-typography-label);
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  caption {
    padding: 14px 18px 0;
    text-align: left;
    font: var(--chanui-typography-body-bold);
  }
  th, td {
    padding: 14px 18px;
    text-align: left;
    border-bottom: 1px solid var(--chanui-color-border);
    white-space: nowrap;
  }
  thead th {
    padding: 12px 18px;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chanui-color-text-muted);
  }
  thead button {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 0 -8px;
    padding: 4px 8px;
    border: 0;
    border-radius: var(--chanui-radius-field);
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  /* 44 px target around the text. */
  thead button::after {
    content: '';
    position: absolute;
    inset: -9px 0;
  }
  thead button.on {
    color: var(--chanui-color-text);
  }
  thead button:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--chanui-color-accent);
  }
  .check {
    width: 1%;
    padding: 0 0 0 6px;
  }
  .check label {
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--chanui-size-touch-min);
    height: var(--chanui-size-touch-min);
    cursor: pointer;
  }
  .check input {
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: var(--chanui-color-accent);
    cursor: inherit;
  }
  .check input:focus-visible {
    outline: var(--chanui-size-focus-ring-width) solid var(--chanui-color-accent);
    outline-offset: var(--chanui-size-focus-ring-gap);
  }
  .selected {
    background: var(--chanui-color-sunken);
  }
  @media (hover: hover) and (pointer: fine) {
    thead button:hover {
      background: var(--chanui-color-active);
    }
  }
  tbody th {
    font: var(--chanui-typography-body-bold);
  }
  tbody tr:last-child > * {
    border-bottom: 0;
  }
  .end {
    text-align: right;
  }
  .muted {
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
    color: var(--chanui-color-text-muted);
  }
</style>
