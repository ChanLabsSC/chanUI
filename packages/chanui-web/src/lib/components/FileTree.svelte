<script lang="ts">
  import { ChevronRight, File, Folder, FolderOpen } from '@lucide/svelte';
  import { enter, exit } from '../motion';

  export type TreeNode = { id: string; name: string; children?: TreeNode[] };
  type Props = {
    label: string;
    nodes: TreeNode[];
    /** Dossiers ouverts. */
    expanded?: string[];
    /** Élément choisi. */
    selected?: string;
    onselect?: (node: TreeNode) => void;
  };

  let { label, nodes, expanded = $bindable([]), selected = $bindable(), onselect }: Props = $props();

  type Row = { node: TreeNode; level: number; parent?: string; pos: number; size: number };
  // Arbre aplati en lignes visibles : aria-level, aria-posinset et aria-setsize décrivent la hiérarchie.
  const rows = $derived.by(() => {
    const out: Row[] = [];
    const walk = (list: TreeNode[], level: number, parent?: string) =>
      list.forEach((node, i) => {
        out.push({ node, level, parent, pos: i + 1, size: list.length });
        if (node.children && expanded.includes(node.id)) walk(node.children, level + 1, node.id);
      });
    walk(nodes, 1);
    return out;
  });

  let focused = $state<string>();
  const current = $derived(rows.some((r) => r.node.id === focused) ? focused : rows[0]?.node.id);
  let list: HTMLElement;

  function setOpen(id: string, open: boolean) {
    expanded = open ? [...expanded, id] : expanded.filter((x) => x !== id);
  }
  function activate(row: Row) {
    if (row.node.children) setOpen(row.node.id, !expanded.includes(row.node.id));
    else {
      selected = row.node.id;
      onselect?.(row.node);
    }
  }
  function focus(id: string) {
    focused = id;
    queueMicrotask(() => list.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus());
  }

  function onKey(e: KeyboardEvent) {
    const i = rows.findIndex((r) => r.node.id === current);
    const row = rows[i];
    if (!row) return;
    const open = expanded.includes(row.node.id);
    if (e.key === 'ArrowDown') rows[i + 1] && focus(rows[i + 1].node.id);
    else if (e.key === 'ArrowUp') rows[i - 1] && focus(rows[i - 1].node.id);
    else if (e.key === 'Home') focus(rows[0].node.id);
    else if (e.key === 'End') focus(rows[rows.length - 1].node.id);
    else if (e.key === 'ArrowRight') {
      if (row.node.children && !open) setOpen(row.node.id, true);
      else if (row.node.children?.length) focus(row.node.children[0].id);
    } else if (e.key === 'ArrowLeft') {
      if (row.node.children && open) setOpen(row.node.id, false);
      else if (row.parent) focus(row.parent);
    } else if (e.key === 'Enter' || e.key === ' ') activate(row);
    else return;
    e.preventDefault();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<ul bind:this={list} class="chanui-tree" role="tree" aria-label={label} onkeydown={onKey}>
  {#each rows as row (row.node.id)}
    {@const folder = !!row.node.children}
    {@const open = expanded.includes(row.node.id)}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <li role="treeitem" data-id={row.node.id} tabindex={row.node.id === current ? 0 : -1} aria-level={row.level}
      aria-setsize={row.size} aria-posinset={row.pos} aria-expanded={folder ? open : undefined}
      aria-selected={folder ? undefined : row.node.id === selected} style:--level={row.level - 1}
      onclick={() => { focused = row.node.id; activate(row); }}
      in:enter={{ y: -4 }} out:exit={{ y: -4 }}>
      <span class="chevron" class:open class:hidden={!folder}><ChevronRight size={16} aria-hidden="true" /></span>
      {#if folder}
        {#if open}<FolderOpen size={18} aria-hidden="true" />{:else}<Folder size={18} aria-hidden="true" />{/if}
      {:else}
        <File size={18} aria-hidden="true" />
      {/if}
      <span class="name">{row.node.name}</span>
    </li>
  {/each}
</ul>

<style>
  .chanui-tree {
    margin: 0;
    padding: var(--chanui-space-8);
    list-style: none;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-8);
    height: 40px;
    padding: 0 var(--chanui-space-12) 0 calc(8px + var(--level) * 20px);
    border-radius: 12px;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-label);
    cursor: pointer;
    user-select: none;
  }
  li :global(svg) {
    flex: none;
    color: var(--chanui-color-text-muted);
  }
  li[aria-selected='true'] {
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
  }
  li[aria-selected='true'] :global(svg) {
    color: var(--chanui-color-accent-text);
  }
  @media (hover: hover) and (pointer: fine) {
    li:hover:not([aria-selected='true']) {
      background: var(--chanui-color-active);
    }
  }
  li:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 var(--chanui-size-focus-ring-width) var(--chanui-color-accent);
  }
  .chevron {
    display: flex;
    transition: rotate var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .chevron.open {
    rotate: 90deg;
  }
  .hidden {
    visibility: hidden;
  }
  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
