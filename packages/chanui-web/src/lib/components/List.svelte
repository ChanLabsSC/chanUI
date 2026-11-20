<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';

  type Props = {
    items: T[];
    /** Nom accessible de la liste. */
    label: string;
    /** Clé stable de chaque ligne. */
    key: (item: T) => string | number;
    row: Snippet<[T]>;
  };

  let { items, label, key, row }: Props = $props();
</script>

<ul class="chanui-list" aria-label={label}>
  {#each items as item (key(item))}
    <li>{@render row(item)}</li>
  {/each}
</ul>

<style>
  .chanui-list {
    margin: 0;
    padding: 0;
    list-style: none;
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    overflow: hidden;
  }
  li {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 18px;
  }
  li + li {
    border-top: 1px solid var(--chanui-color-border);
  }
  li :global(.chanui-list-main) {
    flex: 1;
    min-width: 0;
  }
  li :global(.chanui-list-sub) {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
</style>
