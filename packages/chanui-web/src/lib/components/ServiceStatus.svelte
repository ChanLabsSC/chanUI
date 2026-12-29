<script lang="ts" module>
  export type ServiceState = 'up' | 'degraded' | 'down' | 'unknown';
</script>

<script lang="ts">
  import { t } from '../i18n';
  import type { Tone } from '../toasts.svelte';
  import Badge from './Badge.svelte';

  type Props = {
    name: string;
    status: ServiceState;
    /** Small text under the name: address, response time… */
    detail?: string;
    /** One state per day, oldest first. */
    history?: ServiceState[];
    /** Availability over the history, in percent. */
    uptime?: number;
  };

  let { name, status, detail, history = [], uptime }: Props = $props();
  const tones: Record<ServiceState, Tone> = { up: 'success', degraded: 'warning', down: 'error', unknown: 'neutral' };
</script>

<div class="chanui-service">
  <div class="head">
    <div class="names">
      <span class="name">{name}</span>
      {#if detail}<span class="muted">{detail}</span>{/if}
    </div>
    <Badge tone={tones[status]}>{t(`service_${status}`)}</Badge>
  </div>
  {#if history.length}
    <!-- Bad days are shorter as well as another colour. -->
    <div class="history" aria-hidden="true">{#each history as day, i (i)}<span class={day}></span>{/each}</div>
    <div class="foot muted">
      <span>{t('uptimeOver', { n: history.length })}</span>
      {#if uptime !== undefined}<span>{t('uptime', { n: uptime.toLocaleString(t('locale'), { maximumFractionDigits: 2 }) })}</span>{/if}
    </div>
  {/if}
</div>

<style>
  .chanui-service {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px 18px;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
  }
  .head, .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--chanui-space-12);
  }
  .names {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .name {
    font: var(--chanui-typography-body-bold);
  }
  .muted {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .history {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 28px;
  }
  .history span {
    flex: 1 1 0;
    min-width: 0;
    height: 100%;
    border-radius: 2px;
    background: var(--chanui-color-success-text);
  }
  .history .degraded { height: 65%; background: var(--chanui-color-warning-text); }
  .history .down { height: 35%; background: var(--chanui-color-error-text); }
  .history .unknown { background: var(--chanui-color-border-strong); }
</style>
