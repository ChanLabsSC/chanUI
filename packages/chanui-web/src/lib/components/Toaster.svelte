<script lang="ts">
  import { flip } from 'svelte/animate';
  import { t } from '../i18n';
  import { duration, easing, enter, exit } from '../motion';
  import { toasts } from '../toasts.svelte';
  import Toast from './Toast.svelte';
</script>

<!-- Une seule région par app : à placer une fois, près de la racine. -->
<section class="chanui-toaster" aria-label={t('notifications')} aria-live="polite" aria-relevant="additions">
  {#each toasts as item (item.id)}
    <div animate:flip={{ duration: duration('base'), easing: easing('soft') }} in:enter={{ y: 14 }} out:exit={{ y: 14 }}>
      <Toast {item} />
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
    gap: var(--chanui-size-toast-stack-gap);
    pointer-events: none;
  }
  .chanui-toaster > :global(*) {
    pointer-events: auto;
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
