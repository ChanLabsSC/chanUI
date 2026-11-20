<script lang="ts">
  import { ChevronRight } from '@lucide/svelte';
  import { t } from '../i18n';

  type Crumb = { label: string; href?: string };
  let { items }: { items: Crumb[] } = $props();
</script>

<nav class="chanui-breadcrumb" aria-label={t('breadcrumb')}>
  <ol>
    {#each items as item, i (i)}
      <li>
        {#if i === items.length - 1}
          <span aria-current="page">{item.label}</span>
        {:else}
          <a href={item.href}>{item.label}</a>
          <ChevronRight size={16} aria-hidden="true" />
        {/if}
      </li>
    {/each}
  </ol>
</nav>

<style>
  ol {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--chanui-space-8);
    margin: 0;
    padding: 0;
    list-style: none;
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
    color: var(--chanui-color-text-muted);
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-8);
  }
  a {
    color: inherit;
    border-radius: 4px;
  }
  @media (hover: hover) and (pointer: fine) {
    a:hover {
      color: var(--chanui-color-text);
    }
  }
  a:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  [aria-current='page'] {
    color: var(--chanui-color-text);
    font-weight: var(--chanui-font-weight-bold);
  }
</style>
