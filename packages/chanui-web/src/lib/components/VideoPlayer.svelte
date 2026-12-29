<script lang="ts" module>
  /** WebVTT file. */
  export type SubtitleTrack = { src: string; label: string; lang: string };
  /** `start` in seconds. */
  export type Chapter = { start: number; title: string };
</script>

<script lang="ts">
  import { Captions, List, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from '@lucide/svelte';
  import { t } from '../i18n';
  import { clock } from '../media';
  import Button from './Button.svelte';
  import Popover from './Popover.svelte';
  import Radio from './Radio.svelte';
  import Spinner from './Spinner.svelte';

  type Props = {
    src: string;
    title: string;
    poster?: string;
    time?: number;
    paused?: boolean;
    subtitles?: SubtitleTrack[];
    /** Index in `subtitles`, or -1. */
    subtitle?: number;
    chapters?: Chapter[];
    /** Names of the audio tracks. Browsers cannot switch them: the app gives another `src` in `onaudio`; the position is kept. */
    audioTracks?: string[];
    audio?: number;
    onaudio?: (index: number) => void;
    onended?: () => void;
  };

  let {
    src, title, poster, time = $bindable(0), paused = $bindable(true), subtitles = [], subtitle = $bindable(-1), chapters = [],
    audioTracks = [], audio = 0, onaudio, onended,
  }: Props = $props();
  const id = $props.id();
  let root: HTMLElement;
  let video: HTMLVideoElement;
  let length = $state(0);
  let volume = $state(1);
  let muted = $state(false);
  let waiting = $state(false);
  let failed = $state(false);
  let full = $state(false);
  let awake = $state(true);
  let hovering = $state(false);
  let menus = $state({ chapters: false, tracks: false });
  let timer: ReturnType<typeof setTimeout> | undefined;

  const pct = $derived(length ? (time / length) * 100 : 0);
  const chapter = $derived(chapters.filter((c) => c.start <= time).pop());
  const visible = $derived(awake || paused || hovering || menus.chapters || menus.tracks);

  // Another audio track is another file: come back to the same moment.
  let resume: { time: number; playing: boolean } | undefined;
  let loaded = '';
  $effect.pre(() => {
    if (loaded && src !== loaded) resume = { time: video.currentTime, playing: !video.paused };
    loaded = src;
    failed = false;
  });
  function onloadedmetadata() {
    if (!resume) return;
    video.currentTime = resume.time;
    if (resume.playing) void video.play().catch(() => {});
    resume = undefined;
  }

  $effect(() => {
    subtitles.length;
    [...video.textTracks].forEach((track, i) => (track.mode = i === subtitle ? 'showing' : 'disabled'));
  });
  $effect(() => () => clearTimeout(timer));

  function wake() {
    awake = true;
    clearTimeout(timer);
    timer = setTimeout(() => (awake = false), 3000);
  }
  function seek(to: number) {
    time = Math.min(length, Math.max(0, to));
  }
  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    // iPhone: only the video itself can go full screen.
    else if (root.requestFullscreen) void root.requestFullscreen().catch(() => {});
    else (video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
  }
  function onkeydown(e: KeyboardEvent) {
    wake();
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement;
    // Keys a focused control already uses.
    if (target.matches('input') || target.closest('[role="dialog"]') || (e.key === ' ' && target.matches('button'))) return;
    const run = ({
      ' ': () => (paused = !paused), k: () => (paused = !paused), f: toggleFull, m: () => (muted = !muted),
      ArrowLeft: () => seek(time - 5), ArrowRight: () => seek(time + 5),
      ArrowUp: () => (volume = Math.min(1, volume + 0.1)), ArrowDown: () => (volume = Math.max(0, volume - 0.1)),
    } as Record<string, () => void>)[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!run) return;
    e.preventDefault();
    run();
  }
</script>

<svelte:document onfullscreenchange={() => (full = document.fullscreenElement === root)} />

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
<section bind:this={root} class="chanui-video" class:idle={!visible} aria-label={title} tabindex="0" {onkeydown} onpointermove={wake} onpointerdown={wake} onfocusin={wake}>
  <!-- svelte-ignore a11y_media_has_caption, a11y_click_events_have_key_events (the captions are given by the app) -->
  <video bind:this={video} {src} {poster} playsinline preload="metadata" bind:currentTime={time} bind:duration={length} bind:paused bind:volume bind:muted
    onclick={() => (paused = !paused)} ondblclick={toggleFull} {onloadedmetadata} {onended}
    onwaiting={() => (waiting = true)} onplaying={() => (waiting = false)} oncanplay={() => (waiting = false)} onerror={() => (failed = true)}>
    {#each subtitles as track (track.src)}<track kind="subtitles" src={track.src} label={track.label} srclang={track.lang} />{/each}
  </video>
  {#if failed}<p class="failed" role="alert">{t('videoFailed')}</p>
  {:else if waiting && !paused}<span class="waiting"><Spinner size={32} /></span>{/if}
  <div class="bar" role="presentation" onpointerenter={(e) => (hovering = e.pointerType === 'mouse')} onpointerleave={() => (hovering = false)}>
    <div class="line">
      <span class="title">{title}{#if chapter}<span class="chapter">{chapter.title}</span>{/if}</span>
      <span class="time" aria-hidden="true">{clock(time)} / {clock(length)}</span>
    </div>
    <div class="track">
      {#if length}{#each chapters as c (c.start)}{#if c.start > 0 && c.start < length}<span class="mark" style:left="calc(8px + (100% - 16px) * {c.start / length})"></span>{/if}{/each}{/if}
      <input class="chanui-range" type="range" min="0" max={length || 0} step="0.1" bind:value={time} aria-label={t('seek')}
        aria-valuetext="{clock(time)} / {clock(length)}{chapter ? `, ${chapter.title}` : ''}" style:--pct="{pct}%" />
    </div>
    <div class="controls">
      <Button icon={paused ? Play : Pause} label={paused ? t('play') : t('pause')} onclick={() => (paused = !paused)} />
      <Button variant="ghost" icon={muted || !volume ? VolumeX : Volume2} label={muted ? t('unmute') : t('mute')} onclick={() => (muted = !muted)} />
      <input class="chanui-range volume" type="range" min="0" max="1" step="0.05" bind:value={() => (muted ? 0 : volume), (v) => { volume = v; muted = false; }}
        aria-label={t('volume')} style:--pct="{muted ? 0 : volume * 100}%" />
      <span class="space"></span>
      {#if chapters.length}
        <Popover label={t('chapters')} icon={List} side="top" align="end" width="280px" bind:open={menus.chapters}>
          {#snippet children(close)}
            <div class="choices">
              {#each chapters as c (c.start)}
                <button type="button" aria-current={c === chapter ? 'true' : undefined} onclick={() => { seek(c.start); close(); }}><span>{c.title}</span><span class="time">{clock(c.start)}</span></button>
              {/each}
            </div>
          {/snippet}
        </Popover>
      {/if}
      {#if subtitles.length || audioTracks.length > 1}
        <Popover label={t('subtitlesAndAudio')} icon={Captions} side="top" align="end" width="260px" bind:open={menus.tracks}>
          <div class="choices">
            {#if subtitles.length}
              <fieldset>
                <legend>{t('subtitles')}</legend>
                {#each [t('subtitlesOff'), ...subtitles.map((s) => s.label)] as name, i (i)}
                  <Radio name="{id}-subtitles" value={String(i - 1)} group={String(subtitle)} onchange={() => (subtitle = i - 1)}>{name}</Radio>
                {/each}
              </fieldset>
            {/if}
            {#if audioTracks.length > 1}
              <fieldset>
                <legend>{t('audioTrack')}</legend>
                {#each audioTracks as name, i (i)}
                  <Radio name="{id}-audio" value={String(i)} group={String(audio)} onchange={() => onaudio?.(i)}>{name}</Radio>
                {/each}
              </fieldset>
            {/if}
          </div>
        </Popover>
      {/if}
      <Button variant="ghost" icon={full ? Minimize : Maximize} label={full ? t('exitFullscreen') : t('fullscreen')} onclick={toggleFull} />
    </div>
  </div>
</section>

<style>
  .chanui-video {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    aspect-ratio: 16 / 9;
    min-height: 260px;
    max-width: 100%;
    border-radius: var(--chanui-radius-card);
    /* Black in both themes: bars around the picture. */
    background: #000;
  }
  .chanui-video:fullscreen {
    border-radius: 0;
  }
  .chanui-video:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .idle {
    cursor: none;
  }
  video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    object-fit: contain;
  }
  .failed, .waiting {
    position: absolute;
    top: 30%;
    left: 50%;
    translate: -50% -50%;
    margin: 0;
    padding: 10px 16px;
    border-radius: var(--chanui-radius-input);
    background: var(--chanui-color-surface);
    font: var(--chanui-typography-label);
  }
  .bar {
    position: absolute;
    right: 12px;
    bottom: 12px;
    left: 12px;
    padding: 12px 14px 10px;
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-popover);
    transition:
      opacity var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter),
      translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  .idle .bar:not(:focus-within:has(:focus-visible)) {
    opacity: 0;
    translate: 0 8px;
    pointer-events: none;
  }
  .line {
    display: flex;
    align-items: baseline;
    gap: var(--chanui-space-12);
  }
  .title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: var(--chanui-typography-body-bold);
  }
  .chapter {
    margin-left: 10px;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .time {
    flex: none;
    font: var(--chanui-typography-mono);
    color: var(--chanui-color-text-muted);
    font-variant-numeric: tabular-nums;
  }
  .track {
    position: relative;
  }
  .track .chanui-range {
    display: block;
  }
  .mark {
    position: absolute;
    z-index: 1;
    top: 9px;
    width: 2px;
    height: 6px;
    background: var(--chanui-color-surface);
    pointer-events: none;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .volume {
    width: 88px;
  }
  .space {
    flex: 1;
  }
  .choices {
    max-height: min(320px, 50vh);
    margin: calc(-1 * var(--chanui-space-8));
    padding: 2px;
    overflow-y: auto;
  }
  .choices button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--chanui-space-12);
    width: 100%;
    min-height: 42px;
    padding: 6px var(--chanui-space-12);
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-label);
    text-align: left;
    cursor: pointer;
  }
  .choices button[aria-current] {
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
  }
  .choices button[aria-current] .time {
    color: inherit;
  }
  .choices button:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--chanui-color-accent);
  }
  @media (hover: hover) and (pointer: fine) {
    .choices button:not([aria-current]):hover {
      background: var(--chanui-color-active);
    }
  }
  fieldset {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0 var(--chanui-space-8);
    border: 0;
  }
  legend {
    padding: 6px 0 0;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chanui-color-text-muted);
  }
  @media (max-width: 480px) {
    .volume {
      display: none;
    }
  }
</style>
