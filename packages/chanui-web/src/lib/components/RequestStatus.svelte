<script lang="ts" module>
  export type RequestState = 'requested' | 'approved' | 'downloading' | 'available' | 'declined' | 'failed';
</script>

<script lang="ts">
  import { Ban, Check, Download, Hourglass, X } from '@lucide/svelte';
  import { t } from '../i18n';
  import ProgressBar from './ProgressBar.svelte';

  type Props = {
    /** What was asked for: names the list. */
    label: string;
    state: RequestState;
    /** 0 to 100, while downloading. */
    progress?: number;
    /** Time left, who approved, reason of a refusal… */
    detail?: string;
  };

  let { label, state, progress, detail }: Props = $props();
  const path: RequestState[] = ['requested', 'approved', 'downloading', 'available'];
  // A refusal takes the place of the approval, a failure the place of the download; nothing follows.
  const steps = $derived<RequestState[]>(state === 'declined' ? ['requested', 'declined'] : state === 'failed' ? ['requested', 'approved', 'failed'] : path);
  const at = $derived(steps.indexOf(state));
  const bad = $derived(state === 'declined' || state === 'failed');
  const icons = { requested: Hourglass, approved: Check, downloading: Download, available: Check, declined: Ban, failed: X };
</script>

<div class="chanui-request" class:bad>
  <ol aria-label={label}>
    {#each steps as step, i (step)}
      {@const done = i < at || step === 'available'}
      {@const Icon = done ? Check : icons[step]}
      <li class:done={i <= at && done} class:current={i === at} aria-current={i === at ? 'step' : undefined}>
        <span class="dot" aria-hidden="true">{#if i <= at}<Icon size={14} strokeWidth={2.5} />{/if}</span>
        <span class="name">{t(`request_${step}`)}{#if i < at}<span class="chanui-sr-only">, {t('stepDone')}</span>{/if}</span>
      </li>
    {/each}
  </ol>
  {#if state === 'downloading'}<ProgressBar compact {label} value={progress} />{/if}
  {#if detail}<p>{detail}</p>{/if}
</div>

<style>
  .chanui-request {
    --tone-bg: var(--chanui-color-accent-soft);
    --tone: var(--chanui-color-accent-text);
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-12);
  }
  .bad {
    --tone-bg: var(--chanui-color-error-background);
    --tone: var(--chanui-color-error-text);
  }
  ol {
    display: flex;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-small);
    text-align: center;
  }
  /* Line from the previous step. */
  li + li::before {
    content: '';
    position: absolute;
    top: 12px;
    right: calc(50% + 18px);
    left: calc(-50% + 18px);
    height: 2px;
    border-radius: 1px;
    background: var(--chanui-color-border-strong);
  }
  li:is(.done, .current)::before {
    background: var(--tone);
  }
  .dot {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 26px;
    height: 26px;
    border: 2px solid var(--chanui-color-border-strong);
    border-radius: 50%;
  }
  .done .dot {
    border-color: var(--chanui-color-success-background);
    background: var(--chanui-color-success-background);
    color: var(--chanui-color-success-text);
  }
  .current:not(.done) .dot {
    border-color: var(--tone-bg);
    background: var(--tone-bg);
    color: var(--tone);
  }
  .name {
    max-width: 100%;
    overflow-wrap: break-word;
  }
  .current {
    color: var(--chanui-color-text);
    font-weight: var(--chanui-font-weight-bold);
  }
  .bad .current {
    color: var(--tone);
  }
  li:is(.done, .current):not(.bad *)::before {
    background: var(--chanui-color-success-text);
  }
  p {
    margin: 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
    text-align: center;
  }
</style>
