<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, note, children }: { title: string; note?: string; children: Snippet } = $props();
  const id = $props.id();
</script>

<section aria-labelledby={id}>
  <h2 {id}>{title}</h2>
  {#if note}<p class="note">{note}</p>{/if}
  <div class="content">{@render children()}</div>
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-16);
    padding-top: var(--chanui-space-24);
    border-top: 1px solid var(--chanui-color-border);
  }
  h2 {
    margin: 0;
    font: var(--chanui-typography-title3);
  }
  .note {
    margin: -8px 0 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .content {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-24);
  }
  .content :global(.row) {
    display: flex;
    flex-wrap: wrap;
    gap: var(--chanui-space-16);
    align-items: center;
  }
  .content :global(.grid) {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: var(--chanui-space-24) var(--chanui-space-16);
  }
  .content > :global(h3) {
    margin: 0 0 -8px;
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
</style>
