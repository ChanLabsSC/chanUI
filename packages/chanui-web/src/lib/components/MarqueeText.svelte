<script lang="ts">
  type Props = {
    text: string;
    /** Off: cut with “…”, e.g. while a row of a TV menu does not have the focus. */
    active?: boolean;
  };

  let { text, active = true }: Props = $props();
  /** Reading speed, in px per second. */
  const SPEED = 40;
  let outer = $state(0);
  let inner = $state(0);
  const hidden = $derived(Math.max(0, inner - outer));
  const moving = $derived(active && hidden > 1);
</script>

<span class="chanui-marquee" class:moving bind:clientWidth={outer} title={hidden > 1 ? text : undefined}
  style:--hidden="{-hidden}px" style:--time="{(hidden / SPEED) * 1.6 + 2}s">
  <span class="cut" aria-hidden={moving}>{text}</span>
  <!-- Natural width of the text, and the copy that moves. -->
  <span class="full" aria-hidden={!moving} bind:offsetWidth={inner}>{text}</span>
</span>

<style>
  .chanui-marquee {
    position: relative;
    display: block;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
  }
  .cut {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .full {
    position: absolute;
    top: 0;
    left: 0;
    visibility: hidden;
  }
  .moving .cut {
    visibility: hidden;
  }
  .moving .full {
    visibility: visible;
    animation: chanui-marquee var(--time) var(--chanui-motion-easing-breathe) infinite alternate;
  }
  /* Stops under the pointer, to read at one's own pace. */
  .moving:hover .full {
    animation-play-state: paused;
  }
  /* Waits at both ends. */
  @keyframes chanui-marquee {
    0%, 18% { transform: none; }
    82%, 100% { transform: translateX(var(--hidden)); }
  }
  @media (prefers-reduced-motion: reduce) {
    .moving .cut { visibility: visible; }
    .moving .full { visibility: hidden; }
  }
</style>
