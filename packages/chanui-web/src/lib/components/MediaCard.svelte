<script lang="ts">
  import type { Component } from 'svelte';
  import { ImageOff } from '@lucide/svelte';
  import type { Tone } from '../toasts.svelte';
  import Badge from './Badge.svelte';
  import ProgressBar from './ProgressBar.svelte';

  type Props = {
    title: string;
    subtitle?: string;
    /** Cover address; the fallback icon shows while it is missing or broken. */
    src?: string;
    /** Album (square), film or game (poster), episode (wide). */
    ratio?: 'square' | 'poster' | 'wide';
    href?: string;
    onclick?: (e: MouseEvent) => void;
    badge?: string;
    tone?: Tone;
    /** 0 to 100: how much was watched, read or played. */
    progress?: number;
    /** Lucide icon shown without a cover. */
    fallback?: Component<any>;
    /** Shortcut on the cover (play, request…): shown on hover and focus, always visible on touch screens. */
    action?: { label: string; icon: Component<any>; onclick: () => void };
  };

  let {
    title, subtitle, src, ratio = 'square', href, onclick, badge, tone = 'neutral', progress, fallback = ImageOff, action,
  }: Props = $props();
  let broken = $state<string>();
  const Fallback = $derived(fallback);
</script>

<article class="chanui-media {ratio}">
  <!-- A real link or button whenever there is something to click. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <svelte:element this={href ? 'a' : onclick ? 'button' : 'div'} class="main" {href}
    type={!href && onclick ? 'button' : undefined} {onclick}>
    <span class="cover">
      {#if src && src !== broken}
        <!-- Decorative: the title is written right below. -->
        <img {src} alt="" loading="lazy" decoding="async" onerror={() => (broken = src)} />
      {:else}
        <Fallback size={32} strokeWidth={1.5} aria-hidden="true" />
      {/if}
      {#if badge}<span class="badge"><Badge {tone}>{badge}</Badge></span>{/if}
    </span>
    <span class="title">{title}</span>
    {#if subtitle}<span class="sub">{subtitle}</span>{/if}
  </svelte:element>
  {#if action}
    {@const Icon = action.icon}
    <span class="over">
      <button type="button" class="action" aria-label="{action.label}: {title}" onclick={action.onclick}><Icon size={20} aria-hidden="true" /></button>
    </span>
  {/if}
  {#if progress !== undefined}
    <span class="over bottom"><ProgressBar compact label={title} value={progress} /></span>
  {/if}
</article>

<style>
  .chanui-media {
    --ratio: 1;
    position: relative;
    min-width: 0;
  }
  .poster { --ratio: 2 / 3; }
  .wide { --ratio: 16 / 9; }
  .main {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 0;
    border: 0;
    border-radius: var(--chanui-radius-card);
    background: transparent;
    color: var(--chanui-color-text);
    text-align: left;
    text-decoration: none;
  }
  a.main, button.main {
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .main:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .cover {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    aspect-ratio: var(--ratio);
    margin-bottom: 10px;
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-active);
    color: var(--chanui-color-text-muted);
    overflow: hidden;
    transition: translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .badge {
    position: absolute;
    top: var(--chanui-space-8);
    left: var(--chanui-space-8);
    display: flex;
    max-width: calc(100% - 2 * var(--chanui-space-8));
  }
  .title, .sub {
    /* One line each: rows keep the same height in a grid. */
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .title {
    font: var(--chanui-typography-body-bold);
  }
  .sub {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  /* Same box as the cover, above the link. */
  .over {
    position: absolute;
    inset: 0 0 auto;
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    box-sizing: border-box;
    aspect-ratio: var(--ratio);
    padding: var(--chanui-space-8);
    pointer-events: none;
    transition: translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  .bottom {
    padding: var(--chanui-space-12);
  }
  .bottom > :global(.chanui-progress) {
    flex: 1;
  }
  .over:has(+ .bottom) {
    padding-bottom: 28px;
  }
  .action {
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--chanui-size-control-m);
    height: var(--chanui-size-control-m);
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
    box-shadow: var(--chanui-shadow-popover);
    pointer-events: auto;
    cursor: pointer;
    transition:
      opacity var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      scale var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  .action:active {
    scale: var(--chanui-motion-rules-press-scale);
  }
  .action:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  @media (hover: hover) and (pointer: fine) {
    .action {
      opacity: 0;
    }
    .action:hover {
      background: var(--chanui-color-accent-hover);
    }
    .chanui-media:hover .action, .chanui-media:focus-within .action {
      opacity: 1;
    }
    .chanui-media:hover :is(a, button) .cover, .chanui-media:has(:is(a, button).main):hover .over {
      translate: 0 var(--chanui-motion-rules-hover-lift);
    }
  }
</style>
