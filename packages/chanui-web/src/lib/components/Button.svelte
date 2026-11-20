<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Spinner from './Spinner.svelte';

  type Props = HTMLButtonAttributes & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 's' | 'm' | 'l';
    /** Icône Lucide (ex. `Plus` de `@lucide/svelte`). */
    icon?: Component<any>;
    /** Obligatoire pour un bouton icône seule : devient son nom accessible. */
    label?: string;
    loading?: boolean;
    children?: Snippet;
  };

  let { variant = 'primary', size = 'm', icon, label, loading = false, disabled, type = 'button', children, ...rest }: Props = $props();

  const iconSize = $derived({ s: 16, m: 18, l: 20 }[size]);
  const iconOnly = $derived(!children);
</script>

<button {...rest} {type} class="chanui-btn {variant} {size}" class:icon-only={iconOnly}
  disabled={disabled || loading} aria-busy={loading || undefined} aria-label={iconOnly ? label : rest['aria-label']}>
  {#if loading}
    <Spinner size={iconSize} label={null} />
  {:else if icon}
    {@const Icon = icon}
    <Icon size={iconSize} strokeWidth={2} aria-hidden="true" />
  {/if}
  {@render children?.()}
</button>

<style>
  .chanui-btn {
    --bg: var(--chanui-color-accent);
    --bg-hover: var(--chanui-color-accent-hover);
    --fg: var(--chanui-color-on-accent);
    --halo: var(--chanui-color-accent-soft);
    --border: transparent;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--chanui-space-8);
    box-sizing: border-box;
    height: var(--chanui-size-control-m);
    padding: 0 20px;
    border: 1px solid var(--border);
    border-radius: var(--chanui-radius-pill);
    background: var(--bg);
    color: var(--fg);
    font: var(--chanui-typography-body-bold);
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    /* Survol rapide ; au relâchement, la taille revient et le halo s'efface lentement. */
    transition:
      background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      transform var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter),
      box-shadow var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  .secondary {
    --bg: var(--chanui-color-surface);
    --bg-hover: var(--chanui-color-active);
    --fg: var(--chanui-color-text);
    --halo: var(--chanui-color-active);
    --border: var(--chanui-color-border-strong);
  }
  .ghost {
    --bg: transparent;
    --bg-hover: var(--chanui-color-active);
    --fg: var(--chanui-color-text);
    --halo: var(--chanui-color-active);
  }
  .danger {
    --bg: var(--chanui-color-danger);
    --bg-hover: var(--chanui-color-danger-hover);
    --fg: var(--chanui-color-on-danger);
    --halo: var(--chanui-color-error-background);
  }
  .s { height: var(--chanui-size-control-s); padding: 0 14px; font-size: 13px; }
  .l { height: var(--chanui-size-control-l); padding: 0 26px; font-size: 16px; }
  .icon-only { width: var(--chanui-size-control-m); padding: 0; }
  .icon-only.s { width: var(--chanui-size-control-s); }
  .icon-only.l { width: var(--chanui-size-control-l); }

  @media (hover: hover) and (pointer: fine) {
    .chanui-btn:hover:not(:disabled) {
      background: var(--bg-hover);
    }
  }
  .chanui-btn:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  /* Appui : réduction à 95 %, halo, fond plus sombre. */
  .chanui-btn:active:not(:disabled) {
    transform: scale(var(--chanui-motion-rules-press-scale));
    box-shadow: 0 0 0 var(--chanui-space-8) var(--halo);
    background: color-mix(in srgb, var(--bg-hover) 88%, black);
    transition-duration: var(--chanui-motion-duration-press);
    transition-timing-function: var(--chanui-motion-easing-soft);
  }
  .ghost:active:not(:disabled), .secondary:active:not(:disabled) {
    background: color-mix(in srgb, var(--chanui-color-active) 92%, var(--chanui-color-text));
  }
  .chanui-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .chanui-btn[aria-busy='true'] {
    cursor: progress;
    opacity: 1;
  }
</style>
