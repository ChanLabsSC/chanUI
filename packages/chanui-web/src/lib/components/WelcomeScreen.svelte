<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    /** Nom de l'app, ex. « Chandeploy ». */
    app: string;
    /** Lettre du logo. */
    initial?: string;
    title: string;
    subtitle?: string;
    /** Formulaire ou contenu de l'écran. */
    children: Snippet;
    /** Ligne discrète sous la carte (aide, lien). */
    footer?: Snippet;
    heading?: 'h1' | 'h2' | 'h3';
  };

  let { app, initial = app.charAt(0), title, subtitle, children, footer, heading = 'h1' }: Props = $props();
  const id = $props.id();
</script>

<div class="chanui-welcome">
  <div class="brand" aria-hidden="true">
    <span class="logo">{initial}</span>
    <span class="app">{app}</span>
  </div>
  <section class="card" aria-labelledby={id}>
    <svelte:element this={heading} {id}>{title}</svelte:element>
    {#if subtitle}<p class="sub">{subtitle}</p>{/if}
    <div class="body">{@render children()}</div>
  </section>
  {#if footer}<div class="footer">{@render footer()}</div>{/if}
</div>

<style>
  .chanui-welcome {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--chanui-space-24);
    padding: var(--chanui-space-48) var(--chanui-space-16);
    background: var(--chanui-color-background);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    font: var(--chanui-typography-title3);
  }
  .logo {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 14px;
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  .card {
    box-sizing: border-box;
    width: min(420px, 100%);
    padding: 28px;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-window);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-card);
  }
  h1, h2, h3 {
    margin: 0;
    font: var(--chanui-typography-title2);
  }
  .sub {
    margin: 6px 0 0;
    color: var(--chanui-color-text-muted);
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-16);
    margin-top: var(--chanui-space-24);
  }
  .footer {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
</style>
