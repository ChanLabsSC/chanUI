<script lang="ts">
  import { onMount } from 'svelte';
  import { t } from '../i18n';
  import { exit } from '../motion';
  import { toasts } from '../toasts.svelte';
  import Toast from './Toast.svelte';

  // Pile repliée : le plus récent devant, les autres dépassent derrière (décalage, échelle, opacité des tokens).
  // Au survol ou au focus, la pile se déploie en liste et toutes les fermetures automatiques se mettent en pause.
  let hovered = $state(false);
  let focused = $state(false);
  const expanded = $derived(hovered || focused);
  let heights = $state<Record<number, number>>({});
  let stack = $state({ gap: 10, offset: 10, step: 0.05, opacity: [1, 0.85, 0.6, 0.35], max: 4 });

  onMount(() => {
    const css = getComputedStyle(document.documentElement);
    const num = (name: string) => parseFloat(css.getPropertyValue(`--chanui-${name}`));
    const max = num('motion-toast-stack-max-visible');
    stack = {
      gap: num('size-toast-stack-gap'),
      offset: num('motion-toast-stack-collapsed-offset'),
      step: num('motion-toast-stack-collapsed-scale-step'),
      opacity: Array.from({ length: max }, (_, i) => num(`motion-toast-stack-collapsed-opacity-${i}`)),
      max,
    };
  });

  const h = (id: number) => heights[id] ?? 0;
  const visible = $derived(toasts.slice(0, stack.max));
  const front = $derived(visible[0] ? h(visible[0].id) : 0);
  const area = $derived(
    expanded
      ? visible.reduce((sum, item, i) => sum + h(item.id) + (i ? stack.gap : 0), 0)
      : front + Math.max(0, visible.length - 1) * stack.offset,
  );

  function place(index: number) {
    if (index >= stack.max) return { y: 0, scale: 1, opacity: 0, clip: 0 };
    if (expanded) {
      const y = toasts.slice(0, index).reduce((sum, item) => sum + h(item.id) + stack.gap, 0);
      return { y: -y, scale: 1, opacity: 1, clip: 0 };
    }
    // Le haut de chaque toast arrière dépasse de `offset` au-dessus du précédent ; son excédent en bas est masqué.
    const own = h(toasts[index].id);
    return {
      y: own - front - index * stack.offset,
      scale: 1 - index * stack.step,
      opacity: stack.opacity[index] ?? 0,
      clip: Math.max(0, own - front),
    };
  }

  function onFocusOut(e: FocusEvent) {
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) focused = false;
  }
</script>

<!-- Une seule région par app : à placer une fois, près de la racine. -->
<section class="chanui-toaster" class:expanded aria-label={t('notifications')} aria-live="polite" aria-relevant="additions"
  style:height="{area}px" onmouseenter={() => (hovered = true)} onmouseleave={() => (hovered = false)}
  onfocusin={() => (focused = true)} onfocusout={onFocusOut}>
  {#each toasts as item, i (item.id)}
    {@const p = place(i)}
    <div class="item" class:behind={!expanded && i > 0} bind:clientHeight={heights[item.id]} inert={i >= stack.max || (!expanded && i > 0) ? true : undefined}
      style:z-index={toasts.length - i} style:translate="0 {p.y}px" style:scale={p.scale} style:opacity={p.opacity}
      style:clip-path="inset(0 0 {p.clip}px 0 round 18px)" out:exit={{ y: 14 }}>
      <Toast {item} held={expanded} />
    </div>
  {/each}
</section>

<style>
  .chanui-toaster {
    position: fixed;
    right: var(--chanui-space-24);
    bottom: var(--chanui-space-24);
    z-index: 1000;
    width: var(--chanui-size-toast-width);
    max-width: calc(100vw - 2 * var(--chanui-space-16));
  }
  /* Transitions CSS : si plusieurs toasts arrivent d'un coup, elles se réorientent au lieu de repartir de zéro. */
  .item {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 100%;
    transform-origin: center top;
    transition-property: translate, scale, opacity, clip-path;
    transition-duration: var(--chanui-motion-duration-base);
    transition-timing-function: var(--chanui-motion-easing-enter);
    @starting-style {
      opacity: 0;
      translate: 0 14px;
    }
  }
  /* Derrière, seule la carte dépasse : son contenu s'efface pour ne pas brouiller la bande visible. */
  .item :global(.chanui-toast > *) {
    transition: opacity var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  .behind :global(.chanui-toast > *) {
    opacity: 0;
    transition-duration: var(--chanui-motion-duration-press);
  }
  @media (max-width: 767px) {
    .chanui-toaster {
      left: var(--chanui-space-16);
      right: var(--chanui-space-16);
      bottom: var(--chanui-space-16);
      width: auto;
    }
  }
</style>
