<script lang="ts">
  import type { Snippet } from 'svelte';
  import Avatar from './Avatar.svelte';

  type Props = {
    /** Nom de l'auteur (lu par les lecteurs d'écran, affiché pour les autres). */
    author: string;
    /** Message envoyé par l'utilisateur : à droite, couleur d'accent. */
    mine?: boolean;
    /** Heure lisible, ex. « 14:32 ». */
    time?: string;
    /** État sous le message, ex. « Lu ». */
    status?: string;
    /** Suite d'un message du même auteur : pas de nom ni d'avatar répétés. */
    continued?: boolean;
    children: Snippet;
  };

  let { author, mine = false, time, status, continued = false, children }: Props = $props();
</script>

<div class="chanui-bubble" class:mine class:continued>
  {#if !mine}
    <div class="avatar">{#if !continued}<Avatar name={author} size="s" decorative />{/if}</div>
  {/if}
  <div class="col">
    {#if !continued}<span class="author" class:sr-only={mine}>{author}</span>{/if}
    <div class="msg">{@render children()}</div>
    {#if time || status}
      <span class="meta">{time}{time && status ? ' · ' : ''}{status}</span>
    {/if}
  </div>
</div>

<style>
  .chanui-bubble {
    display: flex;
    gap: var(--chanui-space-8);
    align-items: flex-start;
    margin-top: var(--chanui-space-12);
  }
  .continued {
    margin-top: var(--chanui-space-4);
  }
  .mine {
    justify-content: flex-end;
  }
  /* Avatar en face de la première bulle, sous la ligne du nom. */
  .avatar {
    flex: none;
    width: 36px;
    padding-top: 22px;
  }
  .col {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-width: min(75%, 520px);
    min-width: 0;
  }
  .mine .col {
    align-items: flex-end;
  }
  .author {
    padding: 0 12px;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chanui-color-text-muted);
  }
  .msg {
    padding: 10px 14px;
    border-radius: 18px 18px 18px 6px;
    background: var(--chanui-color-active);
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body);
    overflow-wrap: anywhere;
  }
  .mine .msg {
    border-radius: 18px 18px 6px 18px;
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  .meta {
    padding: 0 12px;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
