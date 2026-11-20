<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Clock, Compass, Lock, ServerCrash, ShieldOff } from '@lucide/svelte';
  import { t } from '../i18n';

  export type StatusKind = 'not-found' | 'error' | 'expired' | 'forbidden' | 'no-vpn';
  type Props = {
    kind: StatusKind;
    /** Remplace le titre par défaut. */
    title?: string;
    /** Remplace le texte par défaut. */
    description?: string;
    /** Détail technique discret, ex. un identifiant d'incident. */
    detail?: string;
    /** Étapes pour s'en sortir (liste numérotée). */
    steps?: string[];
    /** Boutons d'action. */
    actions?: Snippet;
    /** `h1` pour une page entière, `h2` dans un aperçu. */
    heading?: 'h1' | 'h2' | 'h3';
  };

  let { kind, title, description, detail, steps, actions, heading = 'h1' }: Props = $props();
  const id = $props.id();

  const presets = {
    'not-found': { icon: Compass, code: '404', tone: 'neutral' },
    error: { icon: ServerCrash, code: '500', tone: 'error' },
    expired: { icon: Clock, code: '', tone: 'warning' },
    forbidden: { icon: Lock, code: '403', tone: 'warning' },
    'no-vpn': { icon: ShieldOff, code: '', tone: 'info' },
  } as const;
  const p = $derived(presets[kind]);
  const Icon = $derived(p.icon);
</script>

<section class="chanui-status {p.tone}" aria-labelledby={id}>
  <span class="pill"><Icon size={28} aria-hidden="true" /></span>
  {#if p.code}<p class="code" aria-hidden="true">{p.code}</p>{/if}
  <svelte:element this={heading} {id}>{title ?? t(`status_${kind}_title`)}</svelte:element>
  <p class="desc">{description ?? t(`status_${kind}_text`)}</p>
  {#if steps?.length}
    <ol>
      {#each steps as step, i (i)}<li>{step}</li>{/each}
    </ol>
  {/if}
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
  {#if detail}<p class="detail">{detail}</p>{/if}
</section>

<style>
  .chanui-status {
    --pill-bg: var(--chanui-color-active);
    --pill-fg: var(--chanui-color-text-muted);
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 460px;
    margin: 0 auto;
    padding: var(--chanui-space-48) var(--chanui-space-24);
    text-align: center;
  }
  .error { --pill-bg: var(--chanui-color-error-background); --pill-fg: var(--chanui-color-error-text); }
  .warning { --pill-bg: var(--chanui-color-warning-background); --pill-fg: var(--chanui-color-warning-text); }
  .info { --pill-bg: var(--chanui-color-info-background); --pill-fg: var(--chanui-color-info-text); }
  .pill {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    margin-bottom: var(--chanui-space-16);
    border-radius: 50%;
    background: var(--pill-bg);
    color: var(--pill-fg);
  }
  .code {
    margin: 0 0 4px;
    font: var(--chanui-typography-mono);
    font-size: 13px;
    letter-spacing: 0.2em;
    color: var(--chanui-color-text-muted);
  }
  h1, h2, h3 {
    margin: 0;
    font: var(--chanui-typography-title2);
  }
  .desc {
    margin: var(--chanui-space-8) 0 0;
    color: var(--chanui-color-text-muted);
  }
  ol {
    margin: var(--chanui-space-16) 0 0;
    padding: var(--chanui-space-16) var(--chanui-space-16) var(--chanui-space-16) 40px;
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-sunken);
    text-align: left;
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
    line-height: 1.6;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin-top: var(--chanui-space-24);
  }
  .detail {
    margin: var(--chanui-space-24) 0 0;
    font: var(--chanui-typography-mono);
    color: var(--chanui-color-text-muted);
  }
</style>
