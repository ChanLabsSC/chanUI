<script lang="ts">
  import { onMount } from 'svelte';
  import { X } from '@lucide/svelte';
  import { t } from '../i18n';
  import { dismiss, type Toast } from '../toasts.svelte';
  import { toneIcon } from './tone';

  let { item }: { item: Toast } = $props();

  const Icon = $derived(toneIcon[item.tone ?? 'neutral']);
  let remaining = 0;
  let started = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Raisons de pause en cours : survol, focus clavier, onglet caché. */
  const holds = new Set<string>();

  function start() {
    if (remaining <= 0 || timer || holds.size) return;
    started = Date.now();
    timer = setTimeout(() => dismiss(item.id), remaining);
  }
  function pause() {
    if (!timer) return;
    clearTimeout(timer);
    timer = undefined;
    remaining -= Date.now() - started;
  }

  onMount(() => {
    const fallback = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chanui-motion-toast-stack-auto-dismiss'));
    remaining = item.duration ?? fallback;
    if (document.hidden) holds.add('hidden');
    start();
    return pause;
  });

  function hold(reason: string) {
    holds.add(reason);
    pause();
  }
  function release(reason: string) {
    holds.delete(reason);
    start();
  }
</script>

<svelte:document onvisibilitychange={() => (document.hidden ? hold('hidden') : release('hidden'))} />

<div class="chanui-toast {item.tone}" role={item.tone === 'error' ? 'alert' : undefined}
  onmouseenter={() => hold('hover')} onmouseleave={() => release('hover')}
  onfocusin={() => hold('focus')} onfocusout={() => release('focus')}>
  <span class="pill"><Icon size={18} aria-hidden="true" /></span>
  <div class="body">
    <div class="title">{item.title}</div>
    {#if item.description}<div class="desc">{item.description}</div>{/if}
    {#if item.progress !== undefined}
      <div class="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.progress}
        aria-label={item.title}><span style:scale="{item.progress / 100} 1"></span></div>
    {/if}
    {#if item.action}
      <button type="button" class="action" onclick={() => { item.action?.onclick(); dismiss(item.id); }}>
        {item.action.label}
      </button>
    {/if}
  </div>
  <button type="button" class="close" aria-label={t('close')} onclick={() => dismiss(item.id)}>
    <X size={16} aria-hidden="true" />
  </button>
</div>

<style>
  .chanui-toast {
    --pill-bg: var(--chanui-color-active);
    --pill-fg: var(--chanui-color-text-muted);
    box-sizing: border-box;
    width: var(--chanui-size-toast-width);
    max-width: calc(100vw - 2 * var(--chanui-space-16));
    display: flex;
    gap: var(--chanui-space-12);
    align-items: flex-start;
    padding: 14px;
    border-radius: 18px;
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text);
    box-shadow: var(--chanui-shadow-popover);
  }
  .success { --pill-bg: var(--chanui-color-success-background); --pill-fg: var(--chanui-color-success-text); }
  .info { --pill-bg: var(--chanui-color-info-background); --pill-fg: var(--chanui-color-info-text); }
  .warning { --pill-bg: var(--chanui-color-warning-background); --pill-fg: var(--chanui-color-warning-text); }
  .error { --pill-bg: var(--chanui-color-error-background); --pill-fg: var(--chanui-color-error-text); }
  .accent { --pill-bg: var(--chanui-color-accent-soft); --pill-fg: var(--chanui-color-accent-text); }
  .pill {
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--pill-bg);
    color: var(--pill-fg);
  }
  .body {
    flex: 1;
    min-width: 0;
  }
  .title {
    font: var(--chanui-typography-body-bold);
  }
  .desc {
    margin-top: 2px;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .bar {
    margin-top: 10px;
    height: 6px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-active);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--chanui-color-accent);
    transform-origin: left;
    transition: scale var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .action {
    margin-top: 8px;
    min-height: 28px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--chanui-color-accent-text);
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-bold);
    cursor: pointer;
  }
  .close {
    flex: none;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    color: var(--chanui-color-text-muted);
    cursor: pointer;
    transition: background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  @media (hover: hover) and (pointer: fine) {
    .close:hover {
      background: var(--chanui-color-active);
    }
  }
  .action:focus-visible, .close:focus-visible {
    outline: none;
    border-radius: 8px;
    box-shadow: var(--chanui-focus-ring);
  }
  .close:focus-visible {
    border-radius: 50%;
  }
</style>
