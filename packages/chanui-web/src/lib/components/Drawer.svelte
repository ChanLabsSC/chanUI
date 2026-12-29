<script lang="ts">
  import type { Snippet } from 'svelte';
  import { X } from '@lucide/svelte';
  import { t } from '../i18n';
  import { duration, easing } from '../motion';
  import Button from './Button.svelte';

  type Props = {
    open?: boolean;
    title: string;
    description?: string;
    side?: 'end' | 'start';
    width?: string;
    children: Snippet;
    /** Buttons that stay at the bottom while the content scrolls. */
    actions?: Snippet;
  };

  let { open = $bindable(false), title, description, side = 'end', width = '440px', children, actions }: Props = $props();
  const id = $props.id();
  let dialog = $state<HTMLDialogElement>();
  let previous: HTMLElement | null = null;

  $effect(() => {
    if (open && dialog && !dialog.open) {
      previous = document.activeElement as HTMLElement | null;
      dialog.showModal();
    }
  });

  function slide(_node: Element, { out = false } = {}) {
    return {
      duration: duration(out ? 'base' : 'slow'),
      easing: easing(out ? 'exit' : 'enter'),
      css: (_k: number, u: number) => `transform: translateX(${(side === 'end' ? 100 : -100) * u}%);`,
    };
  }
  function onOutroEnd() {
    dialog?.close();
    dialog?.classList.remove('closing');
    previous?.focus();
  }
</script>

<dialog bind:this={dialog} class="chanui-drawer {side}" style:--width={width} aria-labelledby="{id}-title" aria-describedby={description ? `${id}-desc` : undefined}
  oncancel={(e) => { e.preventDefault(); open = false; }}
  onclick={(e) => e.target === dialog && (open = false)}>
  {#if open}
    <div class="panel" in:slide|global out:slide|global={{ out: true }} onoutrostart={() => dialog?.classList.add('closing')} onoutroend={onOutroEnd}>
      <header>
        <div class="heading">
          <h2 id="{id}-title">{title}</h2>
          {#if description}<p id="{id}-desc">{description}</p>{/if}
        </div>
        <Button variant="ghost" icon={X} label={t('close')} onclick={() => (open = false)} />
      </header>
      <div class="body">{@render children()}</div>
      {#if actions}<footer>{@render actions()}</footer>{/if}
    </div>
  {/if}
</dialog>

<style>
  .chanui-drawer {
    position: fixed;
    inset: 0 0 0 auto;
    box-sizing: border-box;
    width: min(var(--width), calc(100vw - var(--chanui-space-32)));
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    overflow: visible;
  }
  .start {
    inset: 0 auto 0 0;
  }
  .chanui-drawer::backdrop {
    background: var(--chanui-shadow-overlay);
    animation: chanui-backdrop-in var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  /* Set by hand, as in Dialog: Svelte no longer updates the block while it leaves. */
  .chanui-drawer:global(.closing)::backdrop {
    opacity: 0;
    animation: chanui-backdrop-out var(--chanui-motion-duration-base) var(--chanui-motion-easing-exit);
  }
  .panel {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    border: 1px solid var(--chanui-color-border);
    border-width: 0 0 0 1px;
    border-radius: var(--chanui-radius-window) 0 0 var(--chanui-radius-window);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
  }
  .start .panel {
    border-width: 0 1px 0 0;
    border-radius: 0 var(--chanui-radius-window) var(--chanui-radius-window) 0;
  }
  header {
    display: flex;
    align-items: flex-start;
    gap: var(--chanui-space-12);
    padding: var(--chanui-space-16) var(--chanui-space-16) var(--chanui-space-12) var(--chanui-space-24);
  }
  .heading {
    flex: 1;
    min-width: 0;
    padding-top: 9px;
  }
  h2 {
    margin: 0;
    font: var(--chanui-typography-title3);
  }
  p {
    margin: 4px 0 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .body {
    flex: 1;
    overflow-y: auto;
    padding: var(--chanui-space-8) var(--chanui-space-24) var(--chanui-space-24);
  }
  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
    padding: var(--chanui-space-16) var(--chanui-space-24) calc(var(--chanui-space-16) + env(safe-area-inset-bottom));
    border-top: 1px solid var(--chanui-color-border);
  }
</style>
