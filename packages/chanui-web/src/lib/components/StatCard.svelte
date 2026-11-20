<script lang="ts">
  import { TrendingDown, TrendingUp } from '@lucide/svelte';
  import { t } from '../i18n';
  import { sparkPath } from '../data';
  import type { Tone } from '../toasts.svelte';

  type Props = {
    label: string;
    /** Valeur déjà formatée, ex. « 12 480 » ou « 98,2 % ». */
    value: string;
    /** Variation formatée, ex. « +4 % cette semaine ». */
    delta?: string;
    /** Sens de la variation : flèche et couleur. */
    direction?: 'up' | 'down';
    /** Couleur de la variation (une hausse n'est pas toujours bonne). */
    tone?: Tone;
    /** Valeurs de la courbe de tendance, de la plus ancienne à la plus récente. */
    trend?: number[];
  };

  let { label, value, delta, direction, tone = 'neutral', trend = [] }: Props = $props();
  const path = $derived(sparkPath(trend, 100, 32));
</script>

<article class="chanui-stat {tone}">
  <h3>{label}</h3>
  <p class="value">{value}</p>
  {#if delta}
    <p class="delta">
      {#if direction === 'up'}<TrendingUp size={16} aria-hidden="true" />{:else if direction === 'down'}<TrendingDown size={16} aria-hidden="true" />{/if}
      {delta}
    </p>
  {/if}
  {#if path}
    <!-- Courbe décorative : la valeur et la variation sont déjà écrites en texte. -->
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <path d="{path} L100 32 L0 32 Z" class="area" />
      <path d={path} class="line" />
    </svg>
    <span class="sr">{t('trend')} : {trend.join(', ')}</span>
  {/if}
</article>

<style>
  .chanui-stat {
    --fg: var(--chanui-color-text-muted);
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 20px 20px 0;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-card);
    overflow: hidden;
  }
  .success { --fg: var(--chanui-color-success-text); }
  .warning { --fg: var(--chanui-color-warning-text); }
  .error { --fg: var(--chanui-color-error-text); }
  .info { --fg: var(--chanui-color-info-text); }
  .accent { --fg: var(--chanui-color-accent-text); }
  h3 {
    margin: 0;
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
  .value {
    margin: 0;
    font: var(--chanui-typography-title1);
    font-variant-numeric: tabular-nums;
  }
  .delta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--fg);
  }
  svg {
    display: block;
    width: calc(100% + 40px);
    height: 48px;
    margin: 12px -20px 0;
    overflow: visible;
  }
  .line {
    fill: none;
    stroke: var(--chanui-color-accent);
    stroke-width: 2;
    stroke-linejoin: round;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .area {
    fill: var(--chanui-color-accent-soft);
    opacity: 0.7;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
