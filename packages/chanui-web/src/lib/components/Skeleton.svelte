<script lang="ts">
  type Props = { width?: string; height?: string; radius?: string; circle?: boolean };

  let { width = '100%', height = '12px', radius = '6px', circle = false }: Props = $props();
</script>

<!-- Purement visuel : le conteneur qui charge porte aria-busy="true". -->
<span class="chanui-skeleton" aria-hidden="true" style:width style:height={circle ? width : height}
  style:border-radius={circle ? '50%' : radius}></span>

<style>
  .chanui-skeleton {
    display: block;
    flex: none;
    background: linear-gradient(90deg, var(--chanui-color-active) 30%, var(--chanui-color-sunken) 50%, var(--chanui-color-active) 70%);
    background-size: 200% 100%;
    animation: chanui-shimmer var(--chanui-motion-duration-loop) var(--chanui-motion-easing-breathe) infinite;
  }
  @media (prefers-reduced-motion: reduce) {
    .chanui-skeleton {
      animation: none;
      background: var(--chanui-color-active);
    }
  }
</style>
