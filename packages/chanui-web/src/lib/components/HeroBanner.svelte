<script lang="ts" module>
  export type HeroSlide = {
    id: string;
    title: string;
    /** Short line above the description: year, length, genre… */
    subtitle?: string;
    description?: string;
    image?: string;
  };
</script>

<script lang="ts" generics="T extends HeroSlide">
  import type { Snippet } from 'svelte';
  import { ChevronLeft, ChevronRight, Pause, Play } from '@lucide/svelte';
  import { t } from '../i18n';
  import { enter } from '../motion';
  import Button from './Button.svelte';

  type Props = {
    /** Accessible name, e.g. “Featured”. */
    label: string;
    slides: T[];
    index?: number;
    headingLevel?: 1 | 2 | 3;
    /** Buttons of a slide. */
    actions?: Snippet<[T]>;
    /** Seconds per slide; 0: only changes by hand. */
    interval?: number;
  };

  let { label, slides, index = $bindable(0), headingLevel = 2, actions, interval = 8 }: Props = $props();
  let stopped = $state(typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let hovered = $state(false);
  let focused = $state(false);
  const many = $derived(slides.length > 1);
  const at = $derived(Math.min(index, slides.length - 1));
  const slide = $derived(slides[at]);
  const running = $derived(many && interval > 0 && !stopped && !hovered && !focused);

  const go = (step: number) => (index = (at + step + slides.length) % slides.length);
  $effect(() => {
    // Read here so that a change by hand starts a full wait again.
    at;
    if (!running) return;
    const timer = setTimeout(() => go(1), interval * 1000);
    return () => clearTimeout(timer);
  });
</script>

{#if slide}
  <section class="chanui-hero" aria-roledescription="carousel" aria-label={label}
    onpointerenter={() => (hovered = true)} onpointerleave={() => (hovered = false)}
    onfocusin={() => (focused = true)} onfocusout={() => (focused = false)}>
    {#key slide.id}
      {#if slide.image}<img src={slide.image} alt="" in:enter={{ speed: 'slower' }} />{/if}
    {/key}
    <div class="body" role="group" aria-roledescription="slide" aria-label={t('imageOf', { n: at + 1, total: slides.length })} aria-live={running ? 'off' : 'polite'}>
      {#key slide.id}
        <div class="text" in:enter={{ y: 8, speed: 'slow' }}>
          <svelte:element this={`h${headingLevel}`} class="title">{slide.title}</svelte:element>
          {#if slide.subtitle}<p class="subtitle">{slide.subtitle}</p>{/if}
          {#if slide.description}<p class="description">{slide.description}</p>{/if}
          {#if actions}<div class="actions">{@render actions(slide)}</div>{/if}
        </div>
      {/key}
    </div>
    {#if many}
      <div class="controls">
        {#if interval > 0}<Button size="s" variant="secondary" icon={stopped ? Play : Pause} label={t(stopped ? 'playSlides' : 'pauseSlides')} onclick={() => (stopped = !stopped)} />{/if}
        <Button size="s" variant="secondary" icon={ChevronLeft} label="{t('previous')}: {label}" onclick={() => go(-1)} />
        <span class="count" aria-hidden="true">{at + 1} / {slides.length}</span>
        <Button size="s" variant="secondary" icon={ChevronRight} label="{t('next')}: {label}" onclick={() => go(1)} />
      </div>
    {/if}
  </section>
{/if}

<style>
  .chanui-hero {
    position: relative;
    container-type: inline-size;
    display: grid;
    min-height: 380px;
    border-radius: var(--chanui-radius-window);
    background: var(--chanui-color-surface);
    overflow: hidden;
  }
  img {
    position: absolute;
    inset: 0 0 0 auto;
    width: 60%;
    height: 100%;
    object-fit: cover;
    /* The picture melts into the panel: the text always sits on the plain colour. */
    mask-image: linear-gradient(to right, transparent, black 45%);
  }
  .body {
    position: relative;
    display: flex;
    align-items: center;
    padding: var(--chanui-space-32) var(--chanui-space-32) calc(var(--chanui-size-control-s) + 2 * var(--chanui-space-24));
  }
  .text {
    width: min(38cqw, 460px);
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-12);
  }
  .title, p {
    margin: 0;
  }
  .title {
    font: var(--chanui-typography-title1);
    text-wrap: balance;
  }
  .subtitle {
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
  .description {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    overflow: hidden;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--chanui-space-12);
    margin-top: var(--chanui-space-8);
  }
  .controls {
    position: absolute;
    bottom: var(--chanui-space-24);
    left: var(--chanui-space-32);
    display: flex;
    align-items: center;
    gap: var(--chanui-space-8);
  }
  .count {
    min-width: 44px;
    text-align: center;
    font: var(--chanui-typography-small);
    font-variant-numeric: tabular-nums;
    color: var(--chanui-color-text-muted);
  }
  /* Narrow: the picture goes above the text. */
  @container (max-width: 640px) {
    img {
      inset: 0 0 auto;
      width: 100%;
      height: 220px;
      mask-image: linear-gradient(to bottom, black 55%, transparent);
    }
    .body {
      padding: 220px var(--chanui-space-16) calc(var(--chanui-size-control-s) + 2 * var(--chanui-space-16));
    }
    .text {
      width: 100%;
    }
    .controls {
      bottom: var(--chanui-space-16);
      left: var(--chanui-space-16);
    }
  }
</style>
