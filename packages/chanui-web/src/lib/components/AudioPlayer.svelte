<script lang="ts">
  import { Pause, Play, Volume2, VolumeX } from '@lucide/svelte';
  import { t } from '../i18n';

  type Props = {
    src: string;
    title: string;
    /** Ligne secondaire, ex. l'auteur ou la date. */
    subtitle?: string;
  };

  let { src, title, subtitle }: Props = $props();
  let paused = $state(true);
  let time = $state(0);
  let length = $state(0);
  let muted = $state(false);

  const clock = (s: number) => {
    const v = Number.isFinite(s) ? Math.floor(s) : 0;
    return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
  };
  const pct = $derived(length ? (time / length) * 100 : 0);
</script>

<div class="chanui-audio">
  <audio {src} preload="metadata" bind:paused bind:currentTime={time} bind:duration={length} bind:muted></audio>
  <button type="button" class="play" aria-label={paused ? t('play') : t('pause')} onclick={() => (paused = !paused)}>
    {#if paused}<Play size={20} aria-hidden="true" />{:else}<Pause size={20} aria-hidden="true" />{/if}
  </button>
  <div class="main">
    <div class="line">
      <span class="title">{title}</span>
      <span class="time" aria-hidden="true">{clock(time)} / {clock(length)}</span>
    </div>
    {#if subtitle}<span class="sub">{subtitle}</span>{/if}
    <input type="range" min="0" max={length || 0} step="0.1" bind:value={time} aria-label={t('seek')}
      aria-valuetext="{clock(time)} / {clock(length)}" style:--pct="{pct}%" />
  </div>
  <button type="button" class="mute" aria-label={muted ? t('unmute') : t('mute')} aria-pressed={muted}
    onclick={() => (muted = !muted)}>
    {#if muted}<VolumeX size={18} aria-hidden="true" />{:else}<Volume2 size={18} aria-hidden="true" />{/if}
  </button>
</div>

<style>
  .chanui-audio {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    padding: 12px 12px 12px 14px;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
  }
  button {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    cursor: pointer;
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .play {
    width: 48px;
    height: 48px;
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
    transition:
      background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      scale var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  .play:active {
    scale: var(--chanui-motion-rules-press-scale);
    transition-duration: var(--chanui-motion-duration-press);
  }
  .mute {
    width: 44px;
    height: 44px;
    background: transparent;
    color: var(--chanui-color-text-muted);
  }
  @media (hover: hover) and (pointer: fine) {
    .play:hover { background: var(--chanui-color-accent-hover); }
    .mute:hover { background: var(--chanui-color-active); }
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .line {
    display: flex;
    gap: var(--chanui-space-12);
    align-items: baseline;
  }
  .title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: var(--chanui-typography-body-bold);
  }
  .time {
    flex: none;
    font: var(--chanui-typography-mono);
    color: var(--chanui-color-text-muted);
    font-variant-numeric: tabular-nums;
  }
  .sub {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  /* Piste : partie lue en accent, le reste en fond actif ; zone de prise de 24 px pour une piste de 6 px. */
  input[type='range'] {
    appearance: none;
    width: 100%;
    height: 24px;
    margin: 0;
    background: transparent;
    cursor: pointer;
  }
  input[type='range']::-webkit-slider-runnable-track {
    height: 6px;
    border-radius: var(--chanui-radius-pill);
    background: linear-gradient(to right, var(--chanui-color-accent) var(--pct), var(--chanui-color-active) var(--pct));
  }
  input[type='range']::-moz-range-track {
    height: 6px;
    border-radius: var(--chanui-radius-pill);
    background: linear-gradient(to right, var(--chanui-color-accent) var(--pct), var(--chanui-color-active) var(--pct));
  }
  input[type='range']::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    margin-top: -5px;
    border: 3px solid var(--chanui-color-surface);
    border-radius: 50%;
    background: var(--chanui-color-accent);
    box-shadow: var(--chanui-shadow-card);
  }
  input[type='range']::-moz-range-thumb {
    width: 10px;
    height: 10px;
    border: 3px solid var(--chanui-color-surface);
    border-radius: 50%;
    background: var(--chanui-color-accent);
  }
  input[type='range']:focus-visible {
    outline: none;
  }
  input[type='range']:focus-visible::-webkit-slider-thumb {
    box-shadow: var(--chanui-focus-ring);
  }
  input[type='range']:focus-visible::-moz-range-thumb {
    box-shadow: var(--chanui-focus-ring);
  }
</style>
