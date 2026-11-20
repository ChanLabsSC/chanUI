<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';

  export type AccordionItem = { id: string; title: string; body?: string };
  type Props = {
    items: AccordionItem[];
    /** Identifiants ouverts. */
    open?: string[];
    /** Plusieurs sections ouvertes à la fois. */
    multiple?: boolean;
    /** Contenu riche d'une section (sinon `body`). */
    content?: Snippet<[AccordionItem]>;
  };

  let { items, open = $bindable([]), multiple = false, content }: Props = $props();
  const uid = $props.id();

  function toggle(id: string) {
    if (open.includes(id)) open = open.filter((x) => x !== id);
    else open = multiple ? [...open, id] : [id];
  }
</script>

<div class="chanui-accordion">
  {#each items as item (item.id)}
    {@const expanded = open.includes(item.id)}
    <div class="item">
      <h3>
        <button type="button" id="{uid}-{item.id}-btn" aria-expanded={expanded} aria-controls="{uid}-{item.id}"
          onclick={() => toggle(item.id)}>
          <span>{item.title}</span>
          <ChevronDown size={18} aria-hidden="true" />
        </button>
      </h3>
      <!-- Toujours dans le DOM pour que la hauteur s'anime (lignes de grille 0fr → 1fr) ; inerte quand fermé. -->
      <div class="panel" class:expanded id="{uid}-{item.id}" role="region" aria-labelledby="{uid}-{item.id}-btn"
        inert={!expanded}>
        <div class="inner">
          <div class="body">
            {#if content}{@render content(item)}{:else}{item.body}{/if}
          </div>
        </div>
      </div>
    </div>
  {/each}
</div>

<style>
  .chanui-accordion {
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    overflow: hidden;
  }
  .item + .item {
    border-top: 1px solid var(--chanui-color-border);
  }
  h3 {
    margin: 0;
  }
  button {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    width: 100%;
    min-height: 56px;
    padding: 0 var(--chanui-space-16) 0 20px;
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body-bold);
    text-align: left;
    cursor: pointer;
    transition: background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  button span {
    flex: 1;
  }
  button :global(svg) {
    flex: none;
    color: var(--chanui-color-text-muted);
    transition: rotate var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  button[aria-expanded='true'] :global(svg) {
    rotate: 180deg;
  }
  @media (hover: hover) and (pointer: fine) {
    button:hover {
      background: var(--chanui-color-active);
    }
  }
  button:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 var(--chanui-size-focus-ring-width) var(--chanui-color-accent);
  }
  .panel {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--chanui-motion-duration-press) var(--chanui-motion-easing-exit);
  }
  .panel.expanded {
    grid-template-rows: 1fr;
    transition: grid-template-rows var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  .inner {
    min-height: 0;
    overflow: hidden;
  }
  .body {
    padding: 0 20px 18px;
    color: var(--chanui-color-text-muted);
    opacity: 0;
    transition: opacity var(--chanui-motion-duration-press) var(--chanui-motion-easing-exit);
  }
  .expanded .body {
    opacity: 1;
    transition: opacity var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
</style>
