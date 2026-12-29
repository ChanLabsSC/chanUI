<script lang="ts">
  import { t } from '../i18n';
  import { clock } from '../media';

  type Props = {
    /** Height of each bar, 0 to 1 (see `peaksFrom`); around 60 fit a phone. */
    peaks: number[];
    /** Seconds. */
    position: number;
    length: number;
    onseek: (seconds: number) => void;
    label?: string;
    height?: string;
  };

  let { peaks, position, length, onseek, label = t('seek'), height = '40px' }: Props = $props();
  const played = $derived(length ? (position / length) * peaks.length : 0);
</script>

<div class="chanui-waveform" style:height>
  <div class="bars" aria-hidden="true">
    {#each peaks as peak, i (i)}
      <span style:height="{Math.max(6, peak * 100)}%" style:--on="{Math.min(1, Math.max(0, played - i)) * 100}%"></span>
    {/each}
  </div>
  <!-- A real range: arrows, screen readers and touch come with it. -->
  <input type="range" min="0" max={length || 0} step="0.1" value={position} aria-label={label} aria-valuetext="{clock(position)} / {clock(length)}"
    oninput={(e) => onseek(e.currentTarget.valueAsNumber)} />
</div>

<style>
  .chanui-waveform {
    position: relative;
    min-width: 0;
    border-radius: var(--chanui-radius-field);
  }
  .bars {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 100%;
  }
  span {
    flex: 1 1 0;
    min-width: 1px;
    max-width: 6px;
    border-radius: var(--chanui-radius-pill);
    background: linear-gradient(to right, var(--chanui-color-accent) var(--on), var(--chanui-color-border-strong) var(--on));
  }
  .bars {
    justify-content: space-between;
  }
  input {
    appearance: none;
    position: absolute;
    /* 44 px target even when the bars are lower. */
    inset: 50% 0 auto;
    width: 100%;
    height: max(100%, var(--chanui-size-touch-min));
    margin: 0;
    opacity: 0;
    translate: 0 -50%;
    cursor: pointer;
  }
  /* No thumb: the point clicked is exactly the point played. */
  input::-webkit-slider-thumb { appearance: none; width: 1px; height: 100%; }
  input::-moz-range-thumb { width: 1px; height: 100%; border: 0; }
  .chanui-waveform:has(:focus-visible) {
    box-shadow: var(--chanui-focus-ring);
  }
</style>
