<script lang="ts" module>
  export type Track = {
    id: string;
    title: string;
    /** Artist, album… */
    subtitle?: string;
    /** Length in seconds. */
    length: number;
    cover?: string;
    favourite?: boolean;
    /** Shown but not playable: missing file, region… */
    disabled?: boolean;
  };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Heart, Pause, Play } from '@lucide/svelte';
  import { t } from '../i18n';
  import { clock } from '../media';

  type Props = {
    label: string;
    tracks: Track[];
    /** Track in the player. */
    current?: string;
    playing?: boolean;
    /** Play this track, or pause it when it is the one playing. */
    onplay: (id: string) => void;
    /** Shows the heart. */
    onfavourite?: (id: string) => void;
    /** End of each row, e.g. a `Menu`. */
    actions?: Snippet<[Track]>;
  };

  let { label, tracks, current, playing = false, onplay, onfavourite, actions }: Props = $props();
</script>

<ol class="chanui-tracks" aria-label={label}>
  {#each tracks as track, i (track.id)}
    {@const on = track.id === current}
    {@const Icon = on && playing ? Pause : Play}
    <li class:on aria-current={on ? 'true' : undefined}>
      <button type="button" class="main" disabled={track.disabled} onclick={() => onplay(track.id)}
        aria-label="{t(on && playing ? 'pause' : 'play')}: {track.title}{track.subtitle ? `, ${track.subtitle}` : ''}">
        <span class="lead">
          <span class="rest">
            {#if on}<span class="bars" class:playing><span></span><span></span><span></span></span>{:else}{i + 1}{/if}
          </span>
          <span class="icon"><Icon size={18} aria-hidden="true" /></span>
        </span>
        {#if track.cover}<img src={track.cover} alt="" loading="lazy" />{/if}
        <span class="text">
          <span class="title">{track.title}</span>
          {#if track.subtitle}<span class="sub">{track.subtitle}</span>{/if}
        </span>
      </button>
      {#if onfavourite}
        <button type="button" class="heart" aria-label="{t('favourite')}: {track.title}" aria-pressed={track.favourite ?? false} onclick={() => onfavourite(track.id)}>
          <Heart size={18} aria-hidden="true" />
        </button>
      {/if}
      <span class="time">{clock(track.length)}</span>
      {@render actions?.(track)}
    </li>
  {/each}
</ol>

<style>
  .chanui-tracks {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-4);
    min-height: 56px;
    padding-right: var(--chanui-space-8);
    border-radius: var(--chanui-radius-input);
  }
  .main {
    flex: 1;
    align-self: stretch;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    padding: 6px var(--chanui-space-8);
    border: 0;
    border-radius: inherit;
    background: transparent;
    color: var(--chanui-color-text);
    text-align: left;
    cursor: pointer;
  }
  .main:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .lead {
    flex: none;
    display: grid;
    place-items: center;
    width: 28px;
    font: var(--chanui-typography-label);
    font-variant-numeric: tabular-nums;
    color: var(--chanui-color-text-muted);
  }
  .rest, .icon {
    grid-area: 1 / 1;
    display: flex;
  }
  .icon {
    opacity: 0;
    color: var(--chanui-color-text);
  }
  .main:focus-visible:not(:disabled) .rest { opacity: 0; }
  .main:focus-visible:not(:disabled) .icon { opacity: 1; }
  img {
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: var(--chanui-radius-field);
    object-fit: cover;
  }
  .text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .title, .sub {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .title {
    font: var(--chanui-typography-body-bold);
  }
  .sub, .time {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .time {
    min-width: 44px;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .on .title, .bars {
    color: var(--chanui-color-accent-text);
  }
  /* Three bars that move with the music. */
  .bars {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 14px;
  }
  .bars span {
    width: 3px;
    height: 100%;
    border-radius: 1px;
    background: currentColor;
    scale: 1 0.35;
    transform-origin: bottom;
  }
  .bars span:nth-child(2) { scale: 1 0.8; }
  .bars span:nth-child(3) { scale: 1 0.55; }
  .playing span {
    animation: chanui-bars calc(var(--chanui-motion-duration-loop) / 2) var(--chanui-motion-easing-breathe) infinite alternate;
  }
  .playing span:nth-child(2) { animation-duration: calc(var(--chanui-motion-duration-loop) / 3); }
  .playing span:nth-child(3) { animation-duration: calc(var(--chanui-motion-duration-loop) / 2.4); }
  @keyframes chanui-bars {
    from { scale: 1 0.25; }
    to { scale: 1 1; }
  }
  .heart {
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
  }
  .heart[aria-pressed='true'] {
    color: var(--chanui-color-accent);
  }
  .heart[aria-pressed='true'] > :global(svg) {
    fill: currentColor;
  }
  button:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 var(--chanui-size-focus-ring-width) var(--chanui-color-accent);
  }
  @media (hover: hover) and (pointer: fine) {
    li:hover, .heart:hover {
      background: var(--chanui-color-active);
    }
    .main:hover:not(:disabled) .rest { opacity: 0; }
    .main:hover:not(:disabled) .icon { opacity: 1; }
  }
</style>
