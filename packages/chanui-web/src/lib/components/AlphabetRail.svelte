<script lang="ts">
  import { t } from '../i18n';

  type Props = {
    /** Letters that have items (see `letterOf`); the others are greyed out. */
    letters: string[];
    /** Letter at the top of the list. */
    current?: string;
    /** Scroll your list to the first item of this letter. */
    onselect: (letter: string) => void;
    label?: string;
  };

  let { letters, current, onselect, label = t('jumpToLetter') }: Props = $props();
  const all = ['#', ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))];
  const usable = $derived(all.filter((l) => letters.includes(l)));
  /** Single stop for Tab. */
  const stop = $derived(current && usable.includes(current) ? current : usable[0]);
  let root: HTMLElement;
  let last = '';

  function pick(letter: string | undefined) {
    if (!letter || letter === last || !usable.includes(letter)) return;
    last = letter;
    onselect(letter);
  }
  /** Slides along the letters without lifting the finger. */
  function slide(e: PointerEvent) {
    if (!root.hasPointerCapture(e.pointerId)) return;
    const box = root.getBoundingClientRect();
    pick(all[Math.min(all.length - 1, Math.max(0, Math.floor(((e.clientY - box.top) / box.height) * all.length)))]);
  }
  function onkeydown(e: KeyboardEvent) {
    const at = usable.indexOf((e.target as HTMLElement).dataset.letter ?? '');
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: usable.length - 1 }[e.key];
    if (next === undefined || !usable[next]) return;
    e.preventDefault();
    root.querySelector<HTMLElement>(`[data-letter="${usable[next]}"]`)?.focus();
    onselect(usable[next]);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div bind:this={root} class="chanui-alphabet" role="group" aria-label={label} {onkeydown}
  onpointerdown={(e) => { last = ''; root.setPointerCapture(e.pointerId); slide(e); }} onpointermove={slide}>
  {#each all as letter (letter)}
    <!-- The pointer is handled above; a click without a pointer comes from a screen reader or the keyboard. -->
    <button type="button" data-letter={letter} disabled={!usable.includes(letter)} tabindex={letter === stop ? 0 : -1}
      aria-current={letter === current ? 'true' : undefined} onclick={(e) => e.detail === 0 && onselect(letter)}><span>{letter}</span></button>
  {/each}
</div>

<style>
  .chanui-alphabet {
    display: flex;
    flex-direction: column;
    width: var(--chanui-size-touch-min);
    height: 100%;
    min-height: 405px;
    touch-action: none;
    user-select: none;
    cursor: pointer;
  }
  button {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text-muted);
    font: var(--chanui-font-weight-bold) 11px/1 var(--chanui-font-family-sans);
    cursor: inherit;
  }
  span {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 15px;
    border-radius: var(--chanui-radius-pill);
  }
  button:disabled {
    opacity: 0.35;
  }
  [aria-current] span {
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  button:focus-visible {
    outline: none;
  }
  button:focus-visible span {
    box-shadow: var(--chanui-focus-ring);
  }
  @media (hover: hover) and (pointer: fine) {
    button:hover:not(:disabled, [aria-current]) {
      color: var(--chanui-color-text);
    }
  }
</style>
