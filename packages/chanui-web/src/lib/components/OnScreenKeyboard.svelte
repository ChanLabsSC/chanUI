<script lang="ts">
  import type { Component } from 'svelte';
  import { ArrowBigUp, Delete } from '@lucide/svelte';
  import { t } from '../i18n';
  import { nearest } from '../spatial';
  import { withoutLast } from '../text';

  type Props = {
    /** Bind the same variable to the field that shows the text. Keys write at its end. */
    value?: string;
    /** `digits`: ten digits only, e.g. for a PIN. */
    layout?: 'text' | 'digits';
    maxlength?: number;
    /** Name read by screen readers. */
    label?: string;
    /** Text of the last key, “OK” by default. */
    submitLabel?: string;
    onsubmit?: (value: string) => void;
  };
  type Key = { text?: string; label?: string; icon?: Component<any>; span?: number; kind?: 'action' | 'submit'; pressed?: boolean; press: () => void };

  let { value = $bindable(''), layout = 'text', maxlength = Infinity, label = t('onScreenKeyboard'), submitLabel = t('ok'), onsubmit }: Props = $props();

  // With "." and "@" on the last row, every ASCII symbol a password may need.
  const SYMBOLS = ['!?"\',;:()&', '#$%*+-=/\\_', '<>[]{}^~`|', 'éèêàçùô'];

  let shift = $state(false);
  let symbols = $state(false);
  let current = $state(0);
  let group: HTMLElement;

  function type(text: string) {
    if (value.length < maxlength) value += text;
    shift = false;
  }
  const char = (c: string): Key => ({ text: c, press: () => type(c) });

  const keys = $derived.by((): Key[] => {
    const erase: Key = { label: t('backspace'), icon: Delete, kind: 'action', press: () => (value = withoutLast(value)) };
    const submit: Key = { text: submitLabel, kind: 'submit', press: () => onsubmit?.(value) };
    if (layout === 'digits') return [...[...'123456789'].map(char), erase, char('0'), submit];
    const rows = symbols ? SYMBOLS : ['1234567890', ...t('keyboardLetters').split(' ')];
    const [a, b, c, d] = rows.map((row) => [...(shift ? row.toUpperCase() : row)].map(char));
    return [
      ...a, ...b, ...c,
      { label: t('shift'), icon: ArrowBigUp, kind: 'action', pressed: shift, press: () => (shift = !shift) },
      ...d,
      { ...erase, span: 2 },
      { text: symbols ? 'abc' : '#?é', label: symbols ? t('letters') : t('symbols'), kind: 'action', span: 2, press: () => (symbols = !symbols) },
      char('@'),
      { text: t('space'), span: 4, press: () => type(' ') },
      char('.'),
      { ...submit, span: 2 },
    ];
  });

  function onkeydown(e: KeyboardEvent) {
    const direction = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const)[e.key];
    if (!direction || e.ctrlKey || e.altKey || e.metaKey) return;
    const buttons = [...group.querySelectorAll('button')];
    const boxes = buttons.map((b) => b.getBoundingClientRect());
    const from = buttons.indexOf(e.target as HTMLButtonElement);
    // At an edge the arrow is left to the page: remote control navigation goes on from there.
    const next = nearest(boxes[from], boxes, direction);
    if (next < 0) return;
    e.preventDefault();
    buttons[next].focus({ focusVisible: true } as FocusOptions);
  }
</script>

<!-- mousedown: a click must not take the focus away from the field. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div bind:this={group} class="chanui-osk {layout}" role="group" aria-label={label} {onkeydown} onmousedown={(e) => e.preventDefault()}>
  {#each keys as key, i (i)}
    <button type="button" class={key.kind} style:grid-column={key.span ? `span ${key.span}` : undefined} tabindex={i === Math.min(current, keys.length - 1) ? 0 : -1}
      aria-label={key.label} aria-pressed={key.pressed} onfocus={() => (current = i)} onclick={() => { current = i; key.press(); }}>
      {#if key.icon}{@const Icon = key.icon}<Icon size={20} aria-hidden="true" />{:else}{key.text}{/if}
    </button>
  {/each}
</div>

<style>
  .chanui-osk {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: var(--chanui-space-8);
    width: 100%;
    max-width: calc(var(--chanui-size-touch-min) * 15);
  }
  .digits {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    max-width: calc(var(--chanui-size-touch-min) * 6);
  }
  button {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: 0;
    height: var(--chanui-size-touch-min);
    padding: 0;
    border: 1px solid var(--chanui-color-border-strong);
    border-radius: var(--chanui-radius-field);
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body-bold);
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .action {
    border-color: transparent;
    background: var(--chanui-color-active);
  }
  .submit, .action[aria-pressed='true'] {
    border-color: transparent;
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  @media (hover: hover) and (pointer: fine) {
    button:hover { background: var(--chanui-color-active); }
    .submit:hover, .action[aria-pressed='true']:hover { background: var(--chanui-color-accent-hover); }
  }
  button:active { background: color-mix(in srgb, var(--chanui-color-active) 88%, var(--chanui-color-text)); }
  .submit:active, .action[aria-pressed='true']:active { background: color-mix(in srgb, var(--chanui-color-accent-hover) 88%, black); }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  @media (max-width: 480px) {
    .chanui-osk:not(.digits) { gap: 4px; }
  }
</style>
