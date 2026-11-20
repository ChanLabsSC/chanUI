<script lang="ts">
  type Props = {
    label: string;
    /** 0 à 100 ; absent = progression inconnue (animation de va-et-vient). */
    value?: number;
    /** Masque le libellé et le pourcentage (le nom reste lu par les lecteurs d'écran). */
    compact?: boolean;
  };

  let { label, value, compact = false }: Props = $props();
  const pct = $derived(value === undefined ? undefined : Math.round(Math.min(100, Math.max(0, value))));
</script>

<div class="chanui-progress">
  {#if !compact}
    <div class="head" aria-hidden="true">
      <span>{label}</span>
      {#if pct !== undefined}<span class="pct">{pct} %</span>{/if}
    </div>
  {/if}
  <div class="track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
    <span class="fill" class:indeterminate={pct === undefined} style:scale={pct === undefined ? undefined : `${pct / 100} 1`}></span>
  </div>
</div>

<style>
  .chanui-progress {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .head {
    display: flex;
    justify-content: space-between;
    font: var(--chanui-typography-small);
  }
  .pct {
    color: var(--chanui-color-text-muted);
  }
  .track {
    height: 8px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-active);
    overflow: hidden;
  }
  /* La barre s'étire par transform (scale), sans recalcul de mise en page. */
  .fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--chanui-color-accent);
    transform-origin: left;
    transition: scale var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .indeterminate {
    width: 40%;
    animation: chanui-indeterminate var(--chanui-motion-duration-loop) var(--chanui-motion-easing-breathe) infinite;
  }
  @keyframes chanui-indeterminate {
    from { translate: -100% 0; }
    to { translate: 250% 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .indeterminate {
      animation: none;
      width: 100%;
      opacity: 0.5;
    }
  }
</style>
