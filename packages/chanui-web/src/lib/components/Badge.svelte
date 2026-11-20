<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Tone } from '../toasts.svelte';

  type Props = {
    tone?: Tone;
    /** Compteur : affiche `99+` au-delà de 99. Remplace le contenu. */
    count?: number;
    /** Nom accessible du compteur (ex. « 3 messages non lus »). */
    label?: string;
    children?: Snippet;
  };

  let { tone = 'neutral', count, label, children }: Props = $props();
</script>

{#if count !== undefined}
  <span class="chanui-counter" class:muted={tone === 'neutral'} aria-label={label}>{count > 99 ? '99+' : count}</span>
{:else}
  <span class="chanui-badge {tone}">{@render children?.()}</span>
{/if}

<style>
  .chanui-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: var(--chanui-radius-pill);
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-medium);
    white-space: nowrap;
    background: var(--chanui-color-active);
    color: var(--chanui-color-text-muted);
  }
  .success { background: var(--chanui-color-success-background); color: var(--chanui-color-success-text); }
  .info { background: var(--chanui-color-info-background); color: var(--chanui-color-info-text); }
  .warning { background: var(--chanui-color-warning-background); color: var(--chanui-color-warning-text); }
  .error { background: var(--chanui-color-error-background); color: var(--chanui-color-error-text); }
  .accent { background: var(--chanui-color-accent-soft); color: var(--chanui-color-accent-text); }
  .chanui-counter {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: 22px;
    height: 22px;
    padding: 0 6px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
    font: var(--chanui-font-weight-bold) 12px/1 var(--chanui-font-family-sans);
  }
  .muted {
    background: var(--chanui-color-active);
    color: var(--chanui-color-text-muted);
  }
</style>
