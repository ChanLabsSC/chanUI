<script lang="ts">
  import { Bell } from '@lucide/svelte';
  import { t } from '../i18n';
  import { notifications } from '../toasts.svelte';
  import Badge from './Badge.svelte';
  import Button from './Button.svelte';
  import Popover from './Popover.svelte';
  import { toneIcon } from './tone';

  let { align = 'end' }: { align?: 'start' | 'end' } = $props();
  let open = $state(false);
  const unread = $derived(notifications.filter((n) => !n.read).length);
  const name = $derived(unread ? `${t('notifications')}, ${t('unreadCount', { n: unread })}` : t('notifications'));

  // Read once the list was seen: they stay marked while it is open.
  let seen = false;
  $effect(() => {
    if (seen && !open) notifications.forEach((n) => (n.read = true));
    seen = open;
  });

  /** Time today, date otherwise. */
  function when(date: Date) {
    const today = date.toDateString() === new Date().toDateString();
    return date.toLocaleString(t('locale'), today ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' });
  }
</script>

<Popover label={t('notifications')} {align} width="360px" bind:open>
  {#snippet trigger(props)}
    <span class="bell">
      <Button {...props} variant="ghost" icon={Bell} label={name} />
      {#if unread}<span class="unread" aria-hidden="true"><Badge tone="accent" count={unread} /></span>{/if}
    </span>
  {/snippet}
  <div class="head">
    <strong>{t('notifications')}</strong>
    {#if notifications.length}<Button variant="ghost" size="s" onclick={() => notifications.splice(0)}>{t('clearNotifications')}</Button>{/if}
  </div>
  {#if notifications.length}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <ul tabindex="0" aria-label={t('notifications')}>
      {#each notifications as n (n.id)}
        {@const Icon = toneIcon[n.tone ?? 'neutral']}
        <li class={n.tone}>
          <span class="icon"><Icon size={18} aria-hidden="true" /></span>
          <div class="text"><span class="title" class:new={!n.read}>{n.title}</span>{#if n.description}<span class="muted">{n.description}</span>{/if}</div>
          <span class="muted">{when(n.time)}</span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="muted">{t('noNotifications')}</p>
  {/if}
</Popover>

<style>
  .bell {
    position: relative;
    display: inline-flex;
  }
  .unread {
    position: absolute;
    top: -2px;
    right: -4px;
    display: flex;
    pointer-events: none;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: var(--chanui-size-control-s);
  }
  ul {
    max-height: 340px;
    margin: var(--chanui-space-8) -8px -8px;
    padding: 0 8px;
    list-style: none;
    overflow-y: auto;
    border-radius: 12px;
  }
  ul:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--chanui-color-accent);
  }
  li {
    display: flex;
    gap: var(--chanui-space-12);
    padding: 10px 0;
  }
  li + li {
    border-top: 1px solid var(--chanui-color-border);
  }
  .icon {
    padding-top: 1px;
    color: var(--chanui-color-text-muted);
  }
  .success .icon { color: var(--chanui-color-success-text); }
  .info .icon { color: var(--chanui-color-info-text); }
  .warning .icon { color: var(--chanui-color-warning-text); }
  .error .icon { color: var(--chanui-color-error-text); }
  .accent .icon { color: var(--chanui-color-accent-text); }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-wrap: anywhere;
  }
  .title {
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
  }
  .new {
    font-weight: var(--chanui-font-weight-bold);
  }
  .muted {
    margin: 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
</style>
