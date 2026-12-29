<script lang="ts" module>
  export type JobState = 'waiting' | 'running' | 'paused' | 'done' | 'failed';
  export type Job = {
    id: string;
    title: string;
    state: JobState;
    /** Size, speed, time left… or the reason of the failure. */
    detail?: string;
    /** 0 to 100; without it the progress is unknown. */
    progress?: number;
  };
</script>

<script lang="ts">
  import { Pause, Play, RefreshCw, X } from '@lucide/svelte';
  import { t } from '../i18n';
  import type { Tone } from '../toasts.svelte';
  import Badge from './Badge.svelte';
  import Button from './Button.svelte';
  import ProgressBar from './ProgressBar.svelte';

  type Props = {
    label: string;
    jobs: Job[];
    /** Each button only shows when its function is given. */
    onpause?: (id: string) => void;
    onresume?: (id: string) => void;
    onretry?: (id: string) => void;
    onremove?: (id: string) => void;
  };

  let { label, jobs, onpause, onresume, onretry, onremove }: Props = $props();
  const tones: Record<JobState, Tone> = { waiting: 'neutral', running: 'info', paused: 'warning', done: 'success', failed: 'error' };
</script>

{#if jobs.length}
  <ul class="chanui-jobs" aria-label={label}>
    {#each jobs as job (job.id)}
      <li>
        <div class="main">
          <div class="head"><span class="title">{job.title}</span><Badge tone={tones[job.state]}>{t(`job_${job.state}`)}</Badge></div>
          {#if job.state === 'running' || job.state === 'paused'}<ProgressBar compact label={job.title} value={job.progress ?? (job.state === 'paused' ? 0 : undefined)} />{/if}
          {#if job.detail}<span class="detail" class:failed={job.state === 'failed'}>{job.detail}</span>{/if}
        </div>
        <div class="buttons">
          {#if onpause && (job.state === 'running' || job.state === 'waiting')}<Button variant="ghost" icon={Pause} label="{t('pause')}: {job.title}" onclick={() => onpause(job.id)} />{/if}
          {#if onresume && job.state === 'paused'}<Button variant="ghost" icon={Play} label="{t('resume')}: {job.title}" onclick={() => onresume(job.id)} />{/if}
          {#if onretry && job.state === 'failed'}<Button variant="ghost" icon={RefreshCw} label="{t('retry')}: {job.title}" onclick={() => onretry(job.id)} />{/if}
          {#if onremove}<Button variant="ghost" icon={X} label="{t('remove')}: {job.title}" onclick={() => onremove(job.id)} />{/if}
        </div>
      </li>
    {/each}
  </ul>
{:else}
  <p class="none">{t('noJobs')}</p>
{/if}

<style>
  .chanui-jobs, .none {
    margin: 0;
    padding: 0;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    list-style: none;
  }
  .none {
    padding: var(--chanui-space-24);
    text-align: center;
    color: var(--chanui-color-text-muted);
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    padding: 12px 10px 12px 18px;
  }
  li + li {
    border-top: 1px solid var(--chanui-color-border);
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .head {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
  }
  .title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: var(--chanui-typography-body-bold);
  }
  .detail {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .failed {
    color: var(--chanui-color-danger-text);
  }
  .buttons {
    display: flex;
  }
</style>
