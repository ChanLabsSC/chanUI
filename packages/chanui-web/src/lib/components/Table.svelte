<script lang="ts" generics="T extends Record<string, unknown>">
  import type { Snippet } from 'svelte';

  type Column = { key: string; label: string; align?: 'start' | 'end'; muted?: boolean };
  type Props = {
    /** Légende lue par les lecteurs d'écran (et affichée si `showCaption`). */
    caption: string;
    showCaption?: boolean;
    columns: Column[];
    rows: T[];
    key: (row: T) => string | number;
    /** Rendu personnalisé d'une cellule ; sinon la valeur brute. */
    cell?: Snippet<[T, Column]>;
  };

  let { caption, showCaption = false, columns, rows, key, cell }: Props = $props();
</script>

<div class="chanui-table">
  <table>
    <caption class:chanui-sr-only={!showCaption}>{caption}</caption>
    <thead>
      <tr>
        {#each columns as col (col.key)}<th scope="col" class={col.align}>{col.label}</th>{/each}
      </tr>
    </thead>
    <tbody>
      {#each rows as row (key(row))}
        <tr>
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

<style>
  .chanui-table {
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    overflow-x: auto;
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
