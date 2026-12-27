// Remote control and gamepad: arrows move the focus to the nearest element in that direction.

export type Direction = 'left' | 'right' | 'up' | 'down';
export type Box = { left: number; top: number; right: number; bottom: number };

const KEYS: Record<string, Direction> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, audio[controls], video[controls], [tabindex]';
/** Widgets that own the arrows on both axes; focus only leaves them when they ignore the key. */
const OWNS_ALL = '[role="menuitem"], [role="option"], [role="gridcell"], [role="grid"], [role="treeitem"], [aria-haspopup][aria-expanded="true"], [role="combobox"][aria-expanded="true"]';
/** Widgets that only need left and right: up and down leave them. */
const OWNS_HORIZONTAL = '[role="slider"], [role="tab"], [role="radio"], input[type="range"], input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="file"])';

/** Index of the box to reach from `from`, or -1. Aligned boxes win over closer ones off the axis. */
export function nearest(from: Box, boxes: Box[], direction: Direction): number {
  const horizontal = direction === 'left' || direction === 'right';
  let best = -1;
  let bestScore = Infinity;
  boxes.forEach((box, i) => {
    // 1 px of tolerance: neighbours may share an edge or a rounding error.
    const ahead = { left: from.left - box.right, right: box.left - from.right, up: from.top - box.bottom, down: box.top - from.bottom }[direction];
    if (ahead < -1) return;
    const aside = horizontal
      ? Math.max(0, box.top - from.bottom, from.top - box.bottom)
      : Math.max(0, box.left - from.right, from.left - box.right);
    const drift = horizontal
      ? Math.abs(box.top + box.bottom - from.top - from.bottom) / 2
      : Math.abs(box.left + box.right - from.left - from.right) / 2;
    const score = Math.max(0, ahead) + aside * 3 + drift * 0.3;
    if (score < bestScore) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}

export type SpatialOptions = {
  /** Area to navigate in; an open dialog always takes over. */
  root?: HTMLElement;
  /** Also read gamepads (stick, D-pad, A to activate, B to go back). */
  gamepad?: boolean;
  /** Back button, when there is no dialog or popup to close. */
  onback?: () => void;
};

/** Starts remote control and gamepad navigation for the page. Returns the function that stops it. */
export function startSpatialNavigation({ root = document.body, gamepad = true, onback }: SpatialOptions = {}): () => void {
  const area = () => [...document.querySelectorAll<HTMLElement>('dialog[open]')].at(-1) ?? root;

  function candidates(): HTMLElement[] {
    return [...area().querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => {
      if (el.tabIndex < 0 || el.matches(':disabled') || el.closest('[inert]')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && el.checkVisibility({ visibilityProperty: true });
    });
  }

  function focus(el: HTMLElement | undefined) {
    if (!el) return;
    el.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function move(direction: Direction): boolean {
    const current = document.activeElement as HTMLElement | null;
    const all = candidates();
    if (!current || current === document.body || !area().contains(current)) {
      focus(all[0]);
      return all.length > 0;
    }
    // An element inside the focused one, or around it, is not a neighbour.
    const others = all.filter((el) => el !== current && !el.contains(current) && !current.contains(el));
    const i = nearest(current.getBoundingClientRect(), others.map((el) => el.getBoundingClientRect()), direction);
    focus(others[i]);
    return i >= 0;
  }

  function back() {
    const dialog = document.querySelector('dialog[open]') && area();
    const active = document.activeElement;
    if (active?.matches(OWNS_ALL) || active?.closest('[role="dialog"], [role="menu"]')) press('Escape');
    else if (dialog) dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    else onback?.();
  }

  /** Same path as a real key, so components answer the gamepad like the keyboard. */
  function press(key: string) {
    const target = document.activeElement ?? document.body;
    const range = target as HTMLInputElement;
    if ((key === 'ArrowLeft' || key === 'ArrowRight') && target.matches('input[type="range"]')) {
      // Browsers ignore synthetic keys on native controls.
      range[key === 'ArrowLeft' ? 'stepDown' : 'stepUp']();
      range.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  }

  function activate() {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) focus(candidates()[0]);
    else if (el.matches('[aria-expanded="true"][role="combobox"], [role="menuitem"], [role="treeitem"]')) press('Enter');
    else el.click();
  }

  const plain = (e: KeyboardEvent) => !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && !e.isComposing;

  function leavesText(el: HTMLElement, direction: Direction): boolean {
    if (el.isContentEditable) return false;
    if (!(el instanceof HTMLTextAreaElement)) return true;
    return direction === 'up' ? el.selectionEnd === 0 : direction === 'down' && el.selectionStart === el.value.length;
  }

  // Capture: up and down leave the widgets that would otherwise swallow them (sliders, radios, closed lists).
  function onCapture(e: KeyboardEvent) {
    const direction = KEYS[e.key];
    const el = e.target as HTMLElement;
    if (!direction || !plain(e) || !(el instanceof HTMLElement) || el.matches(OWNS_ALL)) return;
    const vertical = direction === 'up' || direction === 'down';
    const forced = (vertical && el.matches(`${OWNS_HORIZONTAL}, textarea`)) || el.matches('[role="combobox"][aria-expanded="false"]:not(input)')
      || (!vertical && el.matches('[role="spinbutton"]'));
    if (!forced || !leavesText(el, direction)) return;
    if (move(direction)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  function onBubble(e: KeyboardEvent) {
    if (e.key === 'GoBack' || e.key === 'BrowserBack') {
      e.preventDefault();
      back();
      return;
    }
    const el = e.target as HTMLElement;
    if (e.defaultPrevented || !plain(e)) return;
    // The OK button of a remote is Enter, which browsers ignore on checkboxes and radios.
    if (e.key === 'Enter' && el.matches?.('input[type="checkbox"], input[type="radio"]')) {
      e.preventDefault();
      el.click();
      return;
    }
    const direction = KEYS[e.key];
    if (!direction || (el instanceof HTMLElement && el.matches(`${OWNS_HORIZONTAL}, textarea, [contenteditable]`))) return;
    if (move(direction)) e.preventDefault();
  }

  let frame = 0;
  let held = '';
  let repeatAt = 0;
  function poll(now: number) {
    const pads = navigator.getGamepads().filter((p) => p?.connected);
    frame = pads.length ? requestAnimationFrame(poll) : 0;
    let action = '';
    if (document.hasFocus())
      for (const pad of pads) {
        const down = (i: number) => pad!.buttons[i]?.pressed;
        const [x = 0, y = 0] = pad!.axes;
        const stick = Math.max(Math.abs(x), Math.abs(y)) > 0.6;
        const sideways = Math.abs(x) > Math.abs(y);
        if (down(0)) action = 'ok';
        else if (down(1)) action = 'back';
        else if (down(12) || (stick && !sideways && y < 0)) action = 'ArrowUp';
        else if (down(13) || (stick && !sideways && y > 0)) action = 'ArrowDown';
        else if (down(14) || (stick && sideways && x < 0)) action = 'ArrowLeft';
        else if (down(15) || (stick && sideways && x > 0)) action = 'ArrowRight';
        if (action) break;
      }
    const pressed = action !== held;
    held = action;
    if (!action || (!pressed && (now < repeatAt || !(action in KEYS)))) return;
    // Held direction: a pause, then a steady repeat, like a keyboard.
    repeatAt = now + (pressed ? 400 : 120);
    if (action === 'ok') activate();
    else if (action === 'back') back();
    else press(action);
  }
  const wake = () => (frame ||= requestAnimationFrame(poll));

  window.addEventListener('keydown', onCapture, true);
  window.addEventListener('keydown', onBubble);
  if (gamepad && 'getGamepads' in navigator) {
    window.addEventListener('gamepadconnected', wake);
    wake();
  }
  return () => {
    window.removeEventListener('keydown', onCapture, true);
    window.removeEventListener('keydown', onBubble);
    window.removeEventListener('gamepadconnected', wake);
    cancelAnimationFrame(frame);
  };
}
