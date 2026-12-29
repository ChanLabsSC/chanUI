<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    title: string;
    headingLevel?: 2 | 3 | 4;
    description?: string;
    /** `SettingRow` elements. */
    children: Snippet;
  };

  let { title, headingLevel = 3, description, children }: Props = $props();
  const id = $props.id();
</script>

<section class="chanui-settings" aria-labelledby={id}>
  <svelte:element this={`h${headingLevel}`} {id} class="title">{title}</svelte:element>
  {#if description}<p>{description}</p>{/if}
  <div class="rows">{@render children()}</div>
</section>

<style>
  .title {
    margin: 0;
    font: var(--chanui-typography-title3);
  }
  p {
    margin: 4px 0 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .rows {
    margin-top: var(--chanui-space-12);
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
  }
  .rows > :global(:not([hidden]) ~ *) {
    border-top: 1px solid var(--chanui-color-border);
  }
</style>
