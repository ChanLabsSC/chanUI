<script lang="ts">
  type Props = { width?: string; height?: string; radius?: string; circle?: boolean };

  let { width = '100%', height = '12px', radius = '6px', circle = false }: Props = $props();
</script>

<!-- Purement visuel : le conteneur qui charge porte aria-busy="true". -->
<span class="chanui-skeleton" aria-hidden="true" style:width style:height={circle ? width : height}
  style:border-radius={circle ? '50%' : radius}></span>

<style>
  .chanui-skeleton {
    position: relative;
    display: block;
    flex: none;
    overflow: hidden;
    background: var(--chanui-color-active);
  }
  /* Reflet déplacé par transform : rien n'est redessiné à chaque image. */
  .chanui-skeleton::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent, var(--chanui-color-sunken), transparent);
    translate: -100% 0;
    animation: chanui-sweep var(--chanui-motion-duration-loop) var(--chanui-motion-easing-breathe) infinite;
  }
  @keyframes chanui-sweep {
    to { translate: 100% 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .chanui-skeleton::after {
      display: none;
    }
  }
</style>
