<script lang="ts" module>
  import type { Component } from 'svelte';
  import type { Tone } from '../toasts.svelte';

  export type TimelineItem = {
    id: string;
    title: string;
    /** Already formatted, e.g. “2 h ago”. */
    time?: string;
    description?: string;
    tone?: Tone;
    /** Icon of the event; otherwise the one of its tone. */
    icon?: Component<any>;
  };
</script>

<script lang="ts">
  import { toneIcon } from './tone';

  let { label, items }: { label: string; items: TimelineItem[] } = $props();
</script>

<ol class="chanui-timeline" aria-label={label}>
  {#each items as item (item.id)}
    {@const Icon = item.icon ?? toneIcon[item.tone ?? 'neutral']}
    <li class={item.tone ?? 'neutral'}>
      <span class="pill"><Icon size={18} aria-hidden="true" /></span>
      <div class="body">
        <div class="head"><span class="title">{item.title}</span>{#if item.time}<span class="time">{item.time}</span>{/if}</div>
        {#if item.description}<p>{item.description}</p>{/if}
      </div>
    </li>
  {/each}
</ol>

<style>
  .chanui-timeline {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    --pill-bg: var(--chanui-color-active);
    --pill-fg: var(--chanui-color-text-muted);
    position: relative;
    display: flex;
    gap: var(--chanui-space-16);
    padding-bottom: var(--chanui-space-24);
  }
  li:last-child {
    padding-bottom: 0;
  }
  /* Line from one event to the next. */
  li:not(:last-child)::before {
    content: '';
    position: absolute;
    top: 38px;
    bottom: 4px;
    left: 16px;
    width: 2px;
    border-radius: 1px;
    background: var(--chanui-color-border);
  }
  .success { --pill-bg: var(--chanui-color-success-background); --pill-fg: var(--chanui-color-success-text); }
  .info { --pill-bg: var(--chanui-color-info-background); --pill-fg: var(--chanui-color-info-text); }
  .warning { --pill-bg: var(--chanui-color-warning-background); --pill-fg: var(--chanui-color-warning-text); }
  .error { --pill-bg: var(--chanui-color-error-background); --pill-fg: var(--chanui-color-error-text); }
  .accent { --pill-bg: var(--chanui-color-accent-soft); --pill-fg: var(--chanui-color-accent-text); }
  .pill {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--pill-bg);
    color: var(--pill-fg);
  }
  .body {
    flex: 1;
    min-width: 0;
    padding-top: 5px;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 var(--chanui-space-12);
  }
  .title {
    font: var(--chanui-typography-body-bold);
  }
  .time, p {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  p {
    margin: 2px 0 0;
  }
</style>
