<script lang="ts">
  import { untrack } from 'svelte';
  import { CircleCheck, WifiOff } from '@lucide/svelte';
  import { t } from '../i18n';
  import Button from './Button.svelte';
  import Spinner from './Spinner.svelte';

  type Status = 'online' | 'offline' | 'reconnecting';
  type Props = {
    /** Without it, the browser's own network state, which says nothing about your server. */
    status?: Status;
    /** What offline means here, e.g. “Changes are kept on this device.” */
    description?: string;
    onretry?: () => void;
  };

  let { status, description, onretry }: Props = $props();
  let network = $state<Status>(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online');
  const now = $derived(status ?? network);
  let last: Status = 'online';
  let back = $state(false);

  $effect(() => {
    const was = untrack(() => last);
    last = now;
    if (now !== 'online' || was === 'online') return void (back = false);
    back = true;
    const timer = setTimeout(() => (back = false), 3000);
    return () => clearTimeout(timer);
  });
</script>

<svelte:window ononline={() => (network = 'online')} onoffline={() => (network = 'offline')} />

<!-- Always in the page: screen readers only announce changes inside an existing region. -->
<div class="chanui-connection" role="status">
  {#if now !== 'online'}
    <div class="bar">
      {#if now === 'reconnecting'}<Spinner size={18} label={null} />{:else}<WifiOff size={18} aria-hidden="true" />{/if}
      <span class="text"><strong>{now === 'reconnecting' ? t('reconnecting') : t('offline')}</strong>{#if description}<span>{description}</span>{/if}</span>
      {#if onretry && now === 'offline'}<Button size="s" variant="secondary" onclick={onretry}>{t('retry')}</Button>{/if}
    </div>
  {:else if back}
    <div class="bar back"><CircleCheck size={18} aria-hidden="true" /><strong>{t('backOnline')}</strong></div>
  {/if}
</div>

<style>
  .bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--chanui-space-12);
    min-height: var(--chanui-size-control-m);
    padding: 4px var(--chanui-space-16);
    background: var(--chanui-color-warning-background);
    color: var(--chanui-color-warning-text);
    font: var(--chanui-typography-label);
  }
  .back {
    background: var(--chanui-color-success-background);
    color: var(--chanui-color-success-text);
  }
  .text {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--chanui-space-8);
  }
</style>
