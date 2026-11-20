<script lang="ts" generics="T extends { id: string; label: string }">
  import { tick, type Snippet } from 'svelte';
  import { flip } from 'svelte/animate';
  import { GripVertical } from '@lucide/svelte';
  import { t } from '../i18n';
  import { duration, easing } from '../motion';
  import { move } from '../inputs';

  type Props = {
    label: string;
    items: T[];
    /** Contenu d'une ligne (sinon `label`). */
    row?: Snippet<[T]>;
  };

  let { label, items = $bindable(), row }: Props = $props();
  const id = $props.id();

  /** Élément saisi au clavier, et sa position de départ pour Échap. */
  let grabbed = $state<{ id: string; from: number }>();
  /** Glisser à la souris ou au doigt : décalage visuel de la ligne tenue. */
  let drag = $state<{ id: string; offset: number }>();
  let status = $state('');
  let list: HTMLElement;

  const index = (itemId: string) => items.findIndex((x) => x.id === itemId);
  const say = (key: 'reorderGrabbed' | 'reorderMoved' | 'reorderDropped' | 'reorderCancelled', itemId: string) =>
    (status = t(key, { name: items[index(itemId)].label, pos: index(itemId) + 1, total: items.length }));
  // Déplacer la ligne dans le DOM lui fait perdre le focus : on le rend une fois la mise à jour faite.
  const focusHandle = (itemId: string) =>
    tick().then(() => list.querySelector<HTMLElement>(`[data-handle="${CSS.escape(itemId)}"]`)?.focus());

  function onKey(e: KeyboardEvent, item: T) {
    const i = index(item.id);
    if (e.key === ' ' || e.key === 'Enter') {
      if (grabbed) {
        say('reorderDropped', item.id);
        grabbed = undefined;
      } else {
        grabbed = { id: item.id, from: i };
        say('reorderGrabbed', item.id);
      }
    } else if (grabbed && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      const to = i + (e.key === 'ArrowUp' ? -1 : 1);
      if (to < 0 || to >= items.length) return e.preventDefault();
      items = move(items, i, to);
      say('reorderMoved', item.id);
      focusHandle(item.id);
    } else if (grabbed && (e.key === 'Escape' || e.key === 'Tab')) {
      items = move(items, i, grabbed.from);
      say('reorderCancelled', item.id);
      grabbed = undefined;
      if (e.key === 'Tab') return;
      focusHandle(item.id);
    } else return;
    e.preventDefault();
  }

  // Glisser : la ligne suit le pointeur, les autres s'écartent ; l'ordre change au lâcher.
  // shortcut: lignes supposées de même hauteur (pas = hauteur + écart) ; mesurer chaque ligne si les contenus varient.
  let pitch = 0;
  let startY = 0;
  let settling = $state(false);
  const target = $derived(
    drag ? Math.max(0, Math.min(items.length - 1, index(drag.id) + Math.round(drag.offset / (pitch || 1)))) : -1,
  );
  /** Décalage des lignes voisines pendant le glisser. */
  function shift(i: number) {
    if (!drag) return 0;
    const from = index(drag.id);
    if (i > from && i <= target) return -pitch;
    if (i < from && i >= target) return pitch;
    return 0;
  }
  function down(e: PointerEvent, item: T) {
    if (e.button !== 0 || settling) return;
    const li = (e.currentTarget as HTMLElement).closest('li')!;
    pitch = li.getBoundingClientRect().height + parseFloat(getComputedStyle(list).rowGap || '0');
    startY = e.clientY;
    drag = { id: item.id, offset: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function moveDrag(e: PointerEvent) {
    if (drag && !settling) drag.offset = e.clientY - startY;
  }
  function up() {
    if (!drag || settling) return;
    const d = drag;
    const from = index(d.id);
    const to = target;
    // La ligne se pose d'abord à sa place, puis l'ordre est validé sans autre mouvement.
    settling = true;
    d.offset = (to - from) * pitch;
    setTimeout(() => {
      items = move(items, from, to);
      drag = undefined;
      settling = false;
      say('reorderDropped', d.id);
    }, duration('base'));
  }
</script>

<div class="chanui-sortable">
  <p class="help" id="{id}-help">{t('reorderHelp')}</p>
  <ul bind:this={list} aria-label={label} aria-describedby="{id}-help">
    {#each items as item, i (item.id)}
      <li animate:flip={{ duration: drag ? 0 : duration('base'), easing: easing('soft') }}
        class:lifted={drag?.id === item.id || grabbed?.id === item.id} class:held={drag?.id === item.id && !settling}
        class:moving={!!drag}
        style:translate={drag?.id === item.id ? `0 ${drag.offset}px` : drag ? `0 ${shift(i)}px` : undefined}>
        <button type="button" class="handle" data-handle={item.id} aria-label={t('reorderHandle', { name: item.label })}
          aria-pressed={grabbed?.id === item.id} aria-describedby="{id}-help"
          onkeydown={(e) => onKey(e, item)}
          onpointerdown={(e) => down(e, item)} onpointermove={moveDrag} onpointerup={up} onpointercancel={up}>
          <GripVertical size={18} aria-hidden="true" />
        </button>
        <span class="pos" aria-hidden="true">{i + 1}</span>
        <div class="content">{#if row}{@render row(item)}{:else}{item.label}{/if}</div>
      </li>
    {/each}
  </ul>
  <span class="sr" aria-live="assertive">{status}</span>
</div>

<style>
  .chanui-sortable {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-8);
  }
  .help {
    margin: 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-8);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--chanui-space-8);
    padding: 6px 16px 6px 6px;
    border: 1px solid var(--chanui-color-border);
    border-radius: 16px;
    background: var(--chanui-color-surface);
    font: var(--chanui-typography-label);
    transition:
      box-shadow var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      scale var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  li.moving {
    transition-property: box-shadow, scale, translate;
    transition-duration: var(--chanui-motion-duration-base);
    transition-timing-function: var(--chanui-motion-easing-soft);
  }
  /* La ligne tenue suit le pointeur sans retard. */
  li.held {
    transition-property: box-shadow, scale;
  }
  /* Ligne tenue : soulevée au-dessus des autres. */
  li.lifted {
    z-index: 1;
    border-color: var(--chanui-color-accent);
    box-shadow: var(--chanui-shadow-popover);
    scale: 1.02;
  }
  .handle {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--chanui-size-touch-min);
    height: var(--chanui-size-touch-min);
    padding: 0;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--chanui-color-text-muted);
    cursor: grab;
    touch-action: none;
  }
  .handle[aria-pressed='true'] {
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
  }
  .lifted .handle {
    cursor: grabbing;
  }
  @media (hover: hover) and (pointer: fine) {
    .handle:hover {
      background: var(--chanui-color-active);
    }
  }
  .handle:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .pos {
    width: 2ch;
    font: var(--chanui-typography-mono);
    color: var(--chanui-color-text-muted);
    text-align: right;
  }
  .content {
    flex: 1;
    min-width: 0;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
