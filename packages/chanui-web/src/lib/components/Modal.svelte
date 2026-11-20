<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import type { Tone } from '../toasts.svelte';
  import Dialog from './Dialog.svelte';

  type Props = {
    open?: boolean;
    title: string;
    description?: string;
    /** Pastille d'icône au-dessus du titre (ex. danger pour une suppression). */
    icon?: Component<any>;
    tone?: Exclude<Tone, 'neutral'>;
    /** Boutons en bas à droite. Le premier élément focusable reçoit le focus à l'ouverture. */
    actions?: Snippet;
    children?: Snippet;
  };

  let { open = $bindable(false), title, description, icon, tone = 'error', actions, children }: Props = $props();
  const id = $props.id();
</script>

{#if open}
  <Dialog onclose={() => (open = false)} labelledby="{id}-title" describedby={description ? `${id}-desc` : undefined}>
    <div class="chanui-modal">
      {#if icon}
        {@const Icon = icon}
        <span class="pill {tone}"><Icon size={22} aria-hidden="true" /></span>
      {/if}
      <h2 id="{id}-title">{title}</h2>
      {#if description}<p id="{id}-desc">{description}</p>{/if}
      {@render children?.()}
      {#if actions}<div class="actions">{@render actions()}</div>{/if}
    </div>
  </Dialog>
{/if}

<style>
  .chanui-modal {
    padding: 28px;
  }
  .pill {
    width: 44px;
    height: 44px;
    margin-bottom: var(--chanui-space-16);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .success { background: var(--chanui-color-success-background); color: var(--chanui-color-success-text); }
  .info { background: var(--chanui-color-info-background); color: var(--chanui-color-info-text); }
  .warning { background: var(--chanui-color-warning-background); color: var(--chanui-color-warning-text); }
  .error { background: var(--chanui-color-error-background); color: var(--chanui-color-error-text); }
  .accent { background: var(--chanui-color-accent-soft); color: var(--chanui-color-accent-text); }
  h2 {
    margin: 0;
    font: var(--chanui-typography-title3);
  }
  p {
    margin: 6px 0 0;
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
    line-height: 1.5;
    color: var(--chanui-color-text-muted);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
    margin-top: var(--chanui-space-24);
  }
</style>
