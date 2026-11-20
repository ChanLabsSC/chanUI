<script lang="ts">
  import type { Component, Snippet } from 'svelte';

  type Props = { icon: Component<any>; title: string; description?: string; action?: Snippet };

  let { icon, title, description, action }: Props = $props();
  const Icon = $derived(icon);
</script>

<div class="chanui-empty">
  <span class="pill"><Icon size={24} aria-hidden="true" /></span>
  <p class="title">{title}</p>
  {#if description}<p class="desc">{description}</p>{/if}
  {#if action}<div class="action">{@render action()}</div>{/if}
</div>

<style>
  .chanui-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
    padding: var(--chanui-space-32);
    border-radius: var(--chanui-radius-window);
    border: 1px dashed var(--chanui-color-border-strong);
    background: var(--chanui-color-surface);
  }
  .pill {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--chanui-color-active);
    color: var(--chanui-color-text-muted);
  }
  p {
    margin: 0;
  }
  .title {
    font: var(--chanui-typography-title3);
    font-size: 18px;
  }
  .desc {
    max-width: 320px;
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
    color: var(--chanui-color-text-muted);
  }
  .action {
    margin-top: 6px;
  }
</style>
