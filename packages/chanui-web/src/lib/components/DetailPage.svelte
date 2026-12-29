<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ImageOff } from '@lucide/svelte';

  type Props = {
    title: string;
    heading?: 'h1' | 'h2' | 'h3';
    subtitle?: string;
    /** Wide picture at the top. */
    backdrop?: string;
    cover?: string;
    ratio?: 'square' | 'poster';
    /** Year, length, size… */
    facts?: string[];
    description?: string;
    /** Badges or a `Rating`, under the title. */
    extra?: Snippet;
    actions?: Snippet;
    /** The rest of the page: tracks, episodes, a `Carousel` of similar items… */
    children?: Snippet;
  };

  let { title, heading = 'h1', subtitle, backdrop, cover, ratio = 'square', facts = [], description, extra, actions, children }: Props = $props();
</script>

<article class="chanui-detail" class:has-backdrop={backdrop}>
  {#if backdrop}<img class="backdrop" src={backdrop} alt="" />{/if}
  <div class="top">
    <div class="cover {ratio}">
      {#if cover}<img src={cover} alt="" />{:else}<ImageOff size={32} strokeWidth={1.5} aria-hidden="true" />{/if}
    </div>
    <div class="info">
      <svelte:element this={heading} class="title">{title}</svelte:element>
      {#if subtitle}<p class="subtitle">{subtitle}</p>{/if}
      {#if facts.length}<ul>{#each facts as fact (fact)}<li>{fact}</li>{/each}</ul>{/if}
      {#if extra}<div class="row">{@render extra()}</div>{/if}
      {#if actions}<div class="row actions">{@render actions()}</div>{/if}
    </div>
  </div>
  {#if description}<p class="description">{description}</p>{/if}
  {@render children?.()}
</article>

<style>
  .chanui-detail {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-24);
    padding: var(--chanui-space-24);
    background: var(--chanui-color-background);
  }
  .has-backdrop {
    padding-top: 0;
  }
  .backdrop {
    display: block;
    width: calc(100% + 2 * var(--chanui-space-24));
    height: clamp(180px, 36cqw, 360px);
    margin: 0 calc(-1 * var(--chanui-space-24));
    object-fit: cover;
  }
  .top {
    display: flex;
    align-items: flex-start;
    gap: var(--chanui-space-24);
  }
  .cover {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: clamp(120px, 24cqw, 220px);
    aspect-ratio: 1;
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-active);
    color: var(--chanui-color-text-muted);
    box-shadow: var(--chanui-shadow-popover);
    overflow: hidden;
  }
  .poster {
    aspect-ratio: 2 / 3;
  }
  /* The cover climbs onto the backdrop; the text stays under it, on the plain background. */
  .has-backdrop .cover {
    position: relative;
    margin-top: -72px;
    border: 4px solid var(--chanui-color-background);
  }
  .cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-8);
  }
  .title {
    margin: 0;
    font: var(--chanui-typography-title1);
    text-wrap: balance;
  }
  .subtitle, .description {
    margin: 0;
  }
  .subtitle {
    font: var(--chanui-typography-body-bold);
    color: var(--chanui-color-text-muted);
  }
  .description {
    max-width: 68ch;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 4px var(--chanui-space-16);
    margin: 0;
    padding: 0;
    list-style: none;
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--chanui-space-8);
  }
  .actions {
    margin-top: var(--chanui-space-8);
  }
  @container (max-width: 520px) {
    .top {
      flex-direction: column;
      gap: var(--chanui-space-16);
    }
  }
</style>
