<script lang="ts">
  import { tick } from 'svelte';
  import { X } from '@lucide/svelte';
  import { t } from '../i18n';
  import { enter } from '../motion';

  export type TourStep = {
    /** Élément mis en lumière, ou sélecteur CSS. */
    target: HTMLElement | string;
    title: string;
    text: string;
  };
  type Props = {
    steps: TourStep[];
    open?: boolean;
    index?: number;
    onfinish?: () => void;
  };

  let { steps, open = $bindable(false), index = $bindable(0), onfinish }: Props = $props();
  const id = $props.id();
  let rect = $state<DOMRect>();
  let card = $state<HTMLElement>();
  let previous: HTMLElement | null = null;

  const step = $derived(steps[index]);
  const last = $derived(index === steps.length - 1);
  const resolve = (s: TourStep) => (typeof s.target === 'string' ? document.querySelector<HTMLElement>(s.target) : s.target);

  function measure() {
    const el = step && resolve(step);
    rect = el?.getBoundingClientRect();
  }
  $effect(() => {
    if (!open || !step) return;
    previous ??= document.activeElement as HTMLElement | null;
    const el = resolve(step);
    el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    measure();
    // Le défilement doux bouge la cible : on suit sa position pendant un court instant.
    const until = performance.now() + 700;
    let frame = requestAnimationFrame(function follow() {
      measure();
      if (performance.now() < until) frame = requestAnimationFrame(follow);
    });
    tick().then(() => card?.querySelector<HTMLElement>('.primary')?.focus());
    return () => cancelAnimationFrame(frame);
  });

  function finish() {
    open = false;
    index = 0;
    previous?.focus();
    previous = null;
    onfinish?.();
  }

  const pad = 8;
  const gap = 16;
  // Place la carte sans couvrir la cible : dessous, dessus, à droite, à gauche ; sinon en bas de l'écran.
  const place = $derived.by(() => {
    if (!rect) return { top: 0, left: 0 };
    const w = card?.offsetWidth ?? 360;
    const h = card?.offsetHeight ?? 200;
    const clampX = (x: number) => Math.max(16, Math.min(x, innerWidth - w - 16));
    const clampY = (y: number) => Math.max(16, Math.min(y, innerHeight - h - 16));
    if (rect.bottom + pad + gap + h < innerHeight) return { top: rect.bottom + pad + gap, left: clampX(rect.left) };
    if (rect.top - pad - gap - h > 0) return { top: rect.top - pad - gap - h, left: clampX(rect.left) };
    if (rect.right + pad + gap + w < innerWidth) return { top: clampY(rect.top), left: rect.right + pad + gap };
    if (rect.left - pad - gap - w > 0) return { top: clampY(rect.top), left: rect.left - pad - gap - w };
    return { top: innerHeight - h - 16, left: innerWidth - w - 16 };
  });
</script>

<svelte:window onresize={measure} onscroll={measure} />

{#if open && step && rect}
  <!-- Fond assombri autour de la cible : une seule boîte dont l'ombre couvre le reste de l'écran. -->
  <div class="chanui-tour-spot" aria-hidden="true" style:top="{rect.top - pad}px" style:left="{rect.left - pad}px"
    style:width="{rect.width + 2 * pad}px" style:height="{rect.height + 2 * pad}px"></div>
  <div bind:this={card} class="chanui-tour-card" role="dialog" aria-modal="false" aria-labelledby="{id}-title"
    aria-describedby="{id}-text" style:top="{place.top}px" style:left="{place.left}px" tabindex="-1"
    onkeydown={(e) => e.key === 'Escape' && finish()} in:enter={{ y: 6 }}>
    <div class="head">
      <span class="count">{t('tourStep', { n: index + 1, total: steps.length })}</span>
      <button type="button" class="skip" aria-label={t('tourSkip')} onclick={finish}><X size={16} aria-hidden="true" /></button>
    </div>
    <h2 id="{id}-title">{step.title}</h2>
    <p id="{id}-text">{step.text}</p>
    <div class="actions">
      <div class="dots" aria-hidden="true">
        {#each steps as _, i (i)}<span class:on={i === index}></span>{/each}
      </div>
      {#if index > 0}
        <button type="button" class="ghost" onclick={() => index--}>{t('tourPrevious')}</button>
      {/if}
      <button type="button" class="primary" onclick={() => (last ? finish() : index++)}>{last ? t('tourDone') : t('tourNext')}</button>
    </div>
  </div>
{/if}

<style>
  .chanui-tour-spot {
    position: fixed;
    z-index: 950;
    border-radius: 16px;
    box-shadow: 0 0 0 9999px var(--chanui-shadow-overlay);
    pointer-events: none;
    transition-property: top, left, width, height;
    transition-duration: var(--chanui-motion-duration-slow);
    transition-timing-function: var(--chanui-motion-easing-soft);
  }
  .chanui-tour-card {
    position: fixed;
    z-index: 951;
    box-sizing: border-box;
    width: min(360px, calc(100vw - 32px));
    padding: 18px 20px;
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text);
    box-shadow: var(--chanui-shadow-popover);
    transition-property: top, left;
    transition-duration: var(--chanui-motion-duration-slow);
    transition-timing-function: var(--chanui-motion-easing-soft);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .count {
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chanui-color-accent-text);
  }
  h2 {
    margin: 6px 0 0;
    font: var(--chanui-typography-body-bold);
  }
  p {
    margin: 4px 0 0;
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
    line-height: 1.5;
    color: var(--chanui-color-text-muted);
  }
  .actions {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-8);
    margin-top: var(--chanui-space-16);
  }
  .dots {
    display: flex;
    gap: 6px;
    margin-right: auto;
  }
  .dots span {
    width: 6px;
    height: 6px;
    border-radius: 3px;
    background: var(--chanui-color-border-strong);
    transition: width var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .dots span.on {
    width: 18px;
    background: var(--chanui-color-accent);
  }
  button {
    border: 0;
    cursor: pointer;
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-bold);
  }
  .primary, .ghost {
    height: var(--chanui-size-control-s);
    padding: 0 16px;
    border-radius: var(--chanui-radius-pill);
  }
  .primary {
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  .ghost {
    background: transparent;
    color: var(--chanui-color-text);
  }
  .skip {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    margin: -6px -8px 0 0;
    border-radius: 50%;
    background: transparent;
    color: var(--chanui-color-text-muted);
  }
  @media (hover: hover) and (pointer: fine) {
    .primary:hover { background: var(--chanui-color-accent-hover); }
    .ghost:hover, .skip:hover { background: var(--chanui-color-active); }
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
</style>
