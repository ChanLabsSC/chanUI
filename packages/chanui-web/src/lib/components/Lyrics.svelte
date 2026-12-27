<script lang="ts">
  import { t } from '../i18n';
  import { currentLine, type LyricLine } from '../media';
  import { duration } from '../motion';
  import Button from './Button.svelte';

  type Props = {
    /** From `parseLrc()`, or your own list. Lines without `time` show as plain text. */
    lines: LyricLine[];
    /** Playback position in seconds. */
    position?: number;
    /** Clicking a line jumps to it. */
    onseek?: (seconds: number) => void;
    /** Height of the scrolling area (CSS value). */
    height?: string;
  };

  let { lines, position = 0, onseek, height = '360px' }: Props = $props();
  let scroller: HTMLElement;
  /** Follows the song until the reader scrolls away. */
  let following = $state(true);
  const synced = $derived(lines.some((l) => l.time !== undefined));
  const current = $derived(currentLine(lines, position));

  $effect(() => {
    if (!following || !synced) return;
    const line = scroller.querySelector<HTMLElement>(`[data-line="${Math.max(0, current)}"]`);
    // scrollTo and not scrollIntoView, which would also move the page.
    if (line) scroller.scrollTo({
      top: line.offsetTop - (scroller.clientHeight - line.offsetHeight) / 2,
      behavior: duration('base') > 1 ? 'smooth' : 'auto',
    });
  });

  const stop = () => synced && (following = false);
</script>

<div class="chanui-lyrics">
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div bind:this={scroller} class="scroller" class:synced style:height role="region" aria-label={t('lyrics')} tabindex="0"
    onwheel={stop} ontouchmove={stop} onkeydown={(e) => ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key) && stop()}>
    {#each lines as line, i (i)}
      {#if synced && onseek && line.time !== undefined && line.text}
        <button type="button" class="line" data-line={i} aria-current={i === current ? 'true' : undefined}
          onclick={() => { following = true; onseek(line.time!); }}>{line.text}</button>
      {:else}
        <p class="line" data-line={i} aria-current={synced && i === current ? 'true' : undefined}>{line.text || ' '}</p>
      {/if}
    {:else}
      <p class="none">{t('noLyrics')}</p>
    {/each}
  </div>
  {#if !following}
    <div class="follow"><Button size="s" variant="secondary" onclick={() => (following = true)}>{t('followLyrics')}</Button></div>
  {/if}
</div>

<style>
  .chanui-lyrics {
    position: relative;
  }
  .scroller {
    position: relative;
    box-sizing: border-box;
    padding: var(--chanui-space-16);
    border-radius: var(--chanui-radius-card);
    overflow-y: auto;
  }
  /* Lets the first and last lines reach the middle. */
  .synced::before, .synced::after {
    content: '';
    display: block;
    height: 40%;
  }
  .line {
    display: block;
    width: 100%;
    margin: 0;
    padding: 6px var(--chanui-space-12);
    border: 0;
    border-radius: var(--chanui-radius-input);
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body);
    text-align: left;
  }
  .synced .line {
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-title3);
    transition: color var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .synced .line[aria-current] {
    color: var(--chanui-color-accent-text);
  }
  button.line {
    cursor: pointer;
  }
  @media (hover: hover) and (pointer: fine) {
    button.line:hover {
      background: var(--chanui-color-active);
    }
  }
  .scroller:focus-visible, .line:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 var(--chanui-size-focus-ring-width) var(--chanui-color-accent);
  }
  .none {
    margin: 0;
    color: var(--chanui-color-text-muted);
  }
  .follow {
    position: absolute;
    bottom: var(--chanui-space-12);
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }
  .follow > :global(*) {
    pointer-events: auto;
  }
</style>
