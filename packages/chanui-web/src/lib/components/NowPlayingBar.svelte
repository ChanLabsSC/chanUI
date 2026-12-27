<script lang="ts">
  import { Heart, ListMusic, MicVocal, Music, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX, X } from '@lucide/svelte';
  import type { Component } from 'svelte';
  import { t } from '../i18n';
  import { clock } from '../media';
  import { enter, exit } from '../motion';

  export type QueueTrack = { id: string; title: string; subtitle?: string; cover?: string };
  type RepeatMode = 'off' | 'all' | 'one';
  // Interface only: the app plays the sound and keeps these values up to date.
  // An optional button only shows when its callback is given.
  type Props = {
    title: string;
    subtitle?: string;
    cover?: string;
    playing: boolean;
    /** Seconds. */
    position: number;
    length: number;
    onplay: () => void;
    onseek: (seconds: number) => void;
    onprevious?: () => void;
    onnext?: () => void;
    shuffle?: boolean;
    onshuffle?: () => void;
    repeat?: RepeatMode;
    onrepeat?: (mode: RepeatMode) => void;
    favourite?: boolean;
    onfavourite?: () => void;
    /** 0 to 1. */
    volume?: number;
    onvolume?: (volume: number) => void;
    /** Shown in the queue panel. */
    queue?: QueueTrack[];
    /** `id` of the current track in the queue. */
    current?: string;
    onqueue?: (id: string) => void;
    lyricsOpen?: boolean;
    onlyrics?: () => void;
  };

  let {
    title, subtitle, cover, playing, position, length, onplay, onseek, onprevious, onnext, shuffle = false, onshuffle,
    repeat = 'off', onrepeat, favourite = false, onfavourite, volume = 1, onvolume, queue, current, onqueue, lyricsOpen = false, onlyrics,
  }: Props = $props();
  const id = $props.id();
  let queueOpen = $state(false);
  let queueButton = $state<HTMLButtonElement>();
  let panel = $state<HTMLElement>();
  /** Position under the finger: the sound only jumps when the handle is released. */
  let dragged = $state<number>();
  const shownPosition = $derived(dragged ?? position);
  /** Volume to restore after a mute. */
  let audible = 1;
  const nextRepeat: Record<RepeatMode, RepeatMode> = { off: 'all', all: 'one', one: 'off' };
  const pct = (v: number, max: number) => `${max > 0 ? Math.min(100, (v / max) * 100) : 0}%`;

  function toggleMute() {
    if (volume > 0) audible = volume;
    onvolume?.(volume > 0 ? 0 : audible);
  }
  function closeQueue() {
    queueOpen = false;
    queueButton?.focus();
  }
  $effect(() => {
    if (queueOpen) (panel?.querySelector<HTMLElement>('[aria-current]') ?? panel?.querySelector<HTMLElement>('button'))?.focus();
  });
</script>

{#snippet round(Icon: Component<any>, label: string, onclick: () => void, extra: { pressed?: boolean; class?: string } = {})}
  <button type="button" class="round {extra.class ?? ''}" aria-label={label} aria-pressed={extra.pressed} {onclick}><Icon size={20} aria-hidden="true" /></button>
{/snippet}

<svelte:window onpointerdown={(e) => {
  if (queueOpen && !panel?.contains(e.target as Node) && !queueButton?.contains(e.target as Node)) queueOpen = false;
}} />

<section class="chanui-now-playing" aria-label={t('nowPlaying')}>
  <div class="bar">
    <div class="track">
      <span class="cover">{#if cover}<img src={cover} alt="" />{:else}<Music size={20} aria-hidden="true" />{/if}</span>
      <div class="text">
        <div class="title">{title}</div>
        {#if subtitle}<div class="sub">{subtitle}</div>{/if}
      </div>
      {#if onfavourite}{@render round(Heart, t('favourite'), onfavourite, { pressed: favourite, class: 'wide heart' })}{/if}
    </div>

    <div class="buttons">
      {#if onshuffle}{@render round(Shuffle, t('shuffle'), onshuffle, { pressed: shuffle, class: 'wide' })}{/if}
      {#if onprevious}{@render round(SkipBack, t('previousTrack'), onprevious, { class: 'wide' })}{/if}
      <button type="button" class="round play" aria-label={playing ? t('pause') : t('play')} onclick={onplay}>
        {#if playing}<Pause size={20} aria-hidden="true" />{:else}<Play size={20} aria-hidden="true" />{/if}
      </button>
      {#if onnext}{@render round(SkipForward, t('nextTrack'), onnext)}{/if}
      {#if onrepeat}
        {@render round(repeat === 'one' ? Repeat1 : Repeat, t(`repeat_${repeat}`), () => onrepeat(nextRepeat[repeat]), { class: repeat === 'off' ? 'wide' : 'wide on' })}
      {/if}
    </div>

    <div class="seek">
      <span class="time" aria-hidden="true">{clock(shownPosition)}</span>
      <input class="chanui-range" type="range" min="0" max={length || 0} step="1" value={shownPosition} aria-label={t('seek')}
        aria-valuetext="{clock(shownPosition)} / {clock(length)}" style:--pct={pct(shownPosition, length)}
        oninput={(e) => (dragged = e.currentTarget.valueAsNumber)}
        onchange={(e) => { onseek(e.currentTarget.valueAsNumber); dragged = undefined; }} />
      <span class="time" aria-hidden="true">{clock(length)}</span>
    </div>

    <div class="side">
      {#if onlyrics}{@render round(MicVocal, t('lyrics'), onlyrics, { pressed: lyricsOpen })}{/if}
      {#if queue}
        <button bind:this={queueButton} type="button" class="round" class:on={queueOpen} aria-label={t('queue')} aria-haspopup="dialog"
          aria-expanded={queueOpen} onclick={() => (queueOpen = !queueOpen)}><ListMusic size={20} aria-hidden="true" /></button>
      {/if}
      {#if onvolume}
        <div class="volume">
          {@render round(volume > 0 ? Volume2 : VolumeX, volume > 0 ? t('mute') : t('unmute'), toggleMute)}
          <input class="chanui-range" type="range" min="0" max="1" step="0.05" value={volume} aria-label={t('volume')}
            aria-valuetext={t('percent', { n: Math.round(volume * 100) })} style:--pct={pct(volume, 1)}
            oninput={(e) => onvolume(e.currentTarget.valueAsNumber)} />
        </div>
      {/if}
    </div>
  </div>

  {#if queueOpen && queue}
    <!-- svelte-ignore a11y_interactive_supports_focus -->
    <div bind:this={panel} class="queue" role="dialog" aria-labelledby="{id}-queue" in:enter={{ y: 8 }} out:exit={{ y: 8 }}
      onkeydown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); closeQueue(); } }}>
      <div class="head">
        <h2 id="{id}-queue">{t('queue')}</h2>
        {@render round(X, t('close'), closeQueue)}
      </div>
      {#if queue.length}
        <ol>
          {#each queue as track (track.id)}
            <li>
              <button type="button" class="row" aria-current={track.id === current ? 'true' : undefined} onclick={() => onqueue?.(track.id)}>
                <span class="cover small">{#if track.cover}<img src={track.cover} alt="" loading="lazy" />{:else}<Music size={18} aria-hidden="true" />{/if}</span>
                <span class="text"><span class="title">{track.title}</span>{#if track.subtitle}<span class="sub">{track.subtitle}</span>{/if}</span>
              </button>
            </li>
          {/each}
        </ol>
      {:else}<p class="sub empty">{t('emptyQueue')}</p>{/if}
    </div>
  {/if}
</section>

<style>
  .chanui-now-playing {
    container-type: inline-size;
    position: relative;
    border-top: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-bar);
    color: var(--chanui-color-text);
  }
  .bar {
    display: grid;
    grid-template: 'track buttons side' auto 'track seek side' auto / minmax(0, 1fr) minmax(0, 1.4fr) minmax(0, 1fr);
    align-items: center;
    column-gap: var(--chanui-space-24);
    padding: var(--chanui-space-8) var(--chanui-space-16);
  }
  .track { grid-area: track; }
  .buttons { grid-area: buttons; justify-content: center; }
  .seek { grid-area: seek; gap: var(--chanui-space-8); }
  .side { grid-area: side; justify-content: flex-end; }
  .track, .buttons, .seek, .side, .volume {
    display: flex;
    align-items: center;
    min-width: 0;
  }
  .track { gap: var(--chanui-space-12); }
  .buttons, .side { gap: var(--chanui-space-4); }
  .volume .chanui-range { width: 96px; }
  .cover {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    border-radius: var(--chanui-radius-input);
    background: var(--chanui-color-active);
    color: var(--chanui-color-text-muted);
    overflow: hidden;
  }
  .small { width: 40px; height: 40px; border-radius: var(--chanui-radius-field); }
  img { width: 100%; height: 100%; object-fit: cover; }
  .text { min-width: 0; display: flex; flex-direction: column; }
  .title, .sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .title { font: var(--chanui-typography-body-bold); }
  .sub { font: var(--chanui-typography-small); color: var(--chanui-color-text-muted); }
  .time {
    flex: none;
    min-width: 40px;
    font: var(--chanui-typography-mono);
    color: var(--chanui-color-text-muted);
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  .round {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--chanui-size-touch-min);
    height: var(--chanui-size-touch-min);
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--chanui-color-text-muted);
    cursor: pointer;
    transition:
      background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      scale var(--chanui-motion-duration-slow) var(--chanui-motion-easing-enter);
  }
  .round:active { scale: var(--chanui-motion-rules-press-scale); }
  /* On: soft background as well as colour, so the state does not rest on colour alone. */
  .round[aria-pressed='true'], .on { background: var(--chanui-color-accent-soft); color: var(--chanui-color-accent-text); }
  .heart[aria-pressed='true'] :global(svg) { fill: currentColor; }
  .play { background: var(--chanui-color-accent); color: var(--chanui-color-on-accent); margin: 0 var(--chanui-space-4); }
  .round:focus-visible, .row:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  @media (hover: hover) and (pointer: fine) {
    .round:hover:not(.play, [aria-pressed='true'], .on), .row:hover:not([aria-current]) { background: var(--chanui-color-active); }
    .play:hover { background: var(--chanui-color-accent-hover); }
  }
  .queue {
    position: absolute;
    right: var(--chanui-space-16);
    bottom: calc(100% + var(--chanui-space-8));
    z-index: 750;
    box-sizing: border-box;
    width: min(360px, calc(100% - 2 * var(--chanui-space-16)));
    max-height: min(420px, 60dvh);
    padding: var(--chanui-space-8);
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
    overflow-y: auto;
  }
  .head { display: flex; align-items: center; justify-content: space-between; padding-left: var(--chanui-space-8); }
  h2 { margin: 0; font: var(--chanui-typography-body-bold); }
  ol { margin: 0; padding: 0; list-style: none; }
  .row {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    width: 100%;
    padding: var(--chanui-space-8);
    border: 0;
    border-radius: 14px;
    background: transparent;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .row[aria-current] { background: var(--chanui-color-accent-soft); }
  .row[aria-current] .title { color: var(--chanui-color-accent-text); }
  .empty { margin: 0; padding: var(--chanui-space-16) var(--chanui-space-8); }

  /* Narrow: title, play and next on one line, progress underneath; the rest belongs to the app's player page. */
  @container (max-width: 767px) {
    .bar {
      grid-template: 'track buttons side' auto 'seek seek seek' auto / minmax(0, 1fr) auto auto;
      column-gap: var(--chanui-space-4);
    }
    .wide, .volume { display: none; }
    .cover:not(.small) { width: 44px; height: 44px; }
  }
</style>
