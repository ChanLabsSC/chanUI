<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    /** Titre facultatif (h3 par défaut). */
    title?: string;
    headingLevel?: 2 | 3 | 4;
    /** Lien : toute la carte devient cliquable et se soulève au survol. */
    href?: string;
    children?: Snippet;
    footer?: Snippet;
  };

  let { title, headingLevel = 3, href, children, footer }: Props = $props();
</script>

<article class="chanui-card" class:link={href}>
  {#if title}
    <svelte:element this={`h${headingLevel}`} class="title">
      {#if href}<a {href}>{title}</a>{:else}{title}{/if}
    </svelte:element>
  {/if}
  {@render children?.()}
  {#if footer}<div class="footer">{@render footer()}</div>{/if}
</article>

<style>
  .chanui-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-8);
    padding: 20px;
    border-radius: var(--chanui-radius-card);
    border: 1px solid var(--chanui-color-border);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-card);
    transition:
      translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter),
      box-shadow var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  .title {
    margin: 0;
    font: var(--chanui-typography-body-bold);
    font-size: 17px;
  }
  .title a {
    color: inherit;
    text-decoration: none;
  }
  /* Le lien du titre couvre toute la carte. */
  .title a::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
  }
  .link:hover {
    translate: 0 var(--chanui-motion-rules-hover-lift);
    box-shadow: var(--chanui-shadow-popover);
  }
  .link:has(a:focus-visible) {
    box-shadow: var(--chanui-focus-ring);
  }
  .title a:focus-visible {
    outline: none;
  }
  .footer {
    margin-top: var(--chanui-space-8);
  }
</style>
