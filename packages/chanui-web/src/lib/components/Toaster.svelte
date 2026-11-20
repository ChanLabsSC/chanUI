<script lang="ts">
  import { flip } from 'svelte/animate';
  import { t } from '../i18n';
  import { collapseOut, duration, easing } from '../motion';
  import { toasts } from '../toasts.svelte';
  import Toast from './Toast.svelte';
</script>

<!-- Une seule région par app : à placer une fois, près de la racine. -->
<section class="chanui-toaster" aria-label={t('notifications')} aria-live="polite" aria-relevant="additions">
  {#each toasts as item (item.id)}
    <div animate:flip={{ duration: duration('base'), easing: easing('soft') }} class="item" out:collapseOut={{ y: 14 }}>
      <div class="inner"><Toast {item} /></div>
    </div>
  {/each}
</section>

<style>
  .chanui-toaster {
    position: fixed;
    right: var(--chanui-space-24);
    bottom: var(--chanui-space-24);
    z-index: 1000;
    display: flex;
    flex-direction: column-reverse;
    pointer-events: none;
  }
  .chanui-toaster > :global(*) {
    pointer-events: auto;
  }
  /* Entrée en transition CSS : si plusieurs toasts arrivent d'un coup, elle se réoriente au lieu de repartir de zéro. */
  /* L'écart est dans l'élément : il se referme avec lui, sans saut à la fin. */
  .item {
    display: grid;
    grid-template-rows: 1fr;
    transition:
      opacity var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter),
      translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
    @starting-style {
      opacity: 0;
      translate: 0 14px;
    }
  }
  .inner {
    min-height: 0;
    padding-top: var(--chanui-size-toast-stack-gap);
  }
  @media (max-width: 767px) {
    .chanui-toaster {
      left: var(--chanui-space-16);
      right: var(--chanui-space-16);
      bottom: var(--chanui-space-16);
      align-items: center;
    }
  }
</style>
