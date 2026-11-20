<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Tone } from '../toasts.svelte';
  import { toneIcon } from './tone';

  type Props = {
    tone?: Exclude<Tone, 'neutral' | 'accent'>;
    title: string;
    /** `true` si l'alerte apparaît après le chargement : elle est alors annoncée. */
    live?: boolean;
    children?: Snippet;
  };

  let { tone = 'info', title, live = false, children }: Props = $props();
  const Icon = $derived(toneIcon[tone]);
</script>

<div class="chanui-alert {tone}" role={live ? (tone === 'error' ? 'alert' : 'status') : undefined}>
  <Icon size={20} aria-hidden="true" />
  <div>
    <div class="title">{title}</div>
    {#if children}<div class="text">{@render children()}</div>{/if}
  </div>
</div>

<style>
  .chanui-alert {
    display: flex;
    gap: var(--chanui-space-12);
    align-items: flex-start;
    padding: 14px var(--chanui-space-16);
    border-radius: 16px;
  }
  .chanui-alert > :global(svg) {
    flex: none;
    margin-top: 2px;
  }
  .success { background: var(--chanui-color-success-background); color: var(--chanui-color-success-text); }
  .info { background: var(--chanui-color-info-background); color: var(--chanui-color-info-text); }
  .warning { background: var(--chanui-color-warning-background); color: var(--chanui-color-warning-text); }
  .error { background: var(--chanui-color-error-background); color: var(--chanui-color-error-text); }
  .title {
    font: var(--chanui-typography-body-bold);
  }
  .text {
    margin-top: 2px;
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
  }
</style>
