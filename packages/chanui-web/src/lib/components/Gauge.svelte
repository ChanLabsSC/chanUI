<script lang="ts">
  import { t } from '../i18n';
  import { gaugeLevel } from '../data';

  type Props = {
    label: string;
    /** 0 à 100. */
    value: number;
    /** Détail sous la valeur, ex. « 11,2 Go sur 16 ». */
    detail?: string;
  };

  let { label, value, detail }: Props = $props();
  const pct = $derived(Math.round(Math.min(100, Math.max(0, value))));
  const level = $derived(gaugeLevel(pct));
  const levelText = $derived(t(level === 'critical' ? 'gaugeCritical' : level === 'warning' ? 'gaugeWarning' : 'gaugeNormal'));
  // Anneau ouvert en bas (270°) : longueur de l'arc sur un cercle de rayon 42.
  const ARC = 2 * Math.PI * 42 * 0.75;
</script>

<div class="chanui-gauge {level}" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
  aria-valuetext="{t('percent', { n: pct })}, {levelText}">
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="42" class="track" stroke-dasharray="{ARC} 999" />
    <circle cx="50" cy="50" r="42" class="fill" stroke-dasharray="{(ARC * pct) / 100} 999" />
  </svg>
  <div class="center" aria-hidden="true">
    <span class="value">{pct}<small> %</small></span>
    <span class="level">{levelText}</span>
  </div>
  <div class="text" aria-hidden="true">
    <span class="label">{label}</span>
    {#if detail}<span class="detail">{detail}</span>{/if}
  </div>
</div>

<style>
  .chanui-gauge {
    --fg: var(--chanui-color-success-text);
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 168px;
  }
  .warning { --fg: var(--chanui-color-warning-text); }
  .critical { --fg: var(--chanui-color-error-text); }
  svg {
    width: 140px;
    height: 140px;
    /* L'ouverture de l'anneau est en bas. */
    rotate: 135deg;
  }
  circle {
    fill: none;
    stroke-width: 9;
    stroke-linecap: round;
  }
  .track {
    stroke: var(--chanui-color-active);
  }
  .fill {
    stroke: var(--fg);
    transition:
      stroke-dasharray var(--chanui-motion-duration-slow) var(--chanui-motion-easing-soft),
      stroke var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .center {
    position: absolute;
    top: 0;
    height: 140px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  .value {
    font: var(--chanui-typography-title2);
    font-variant-numeric: tabular-nums;
  }
  small {
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
  .level {
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--fg);
  }
  .text {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: -8px;
    text-align: center;
  }
  .label {
    font: var(--chanui-typography-label);
  }
  .detail {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
</style>
