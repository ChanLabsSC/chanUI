<script lang="ts" module>
  export type Profile = {
    id: string;
    name: string;
    image?: string;
    /** Shows a lock: the app asks for the code after `onselect`. */
    locked?: boolean;
  };
</script>

<script lang="ts">
  import { Lock, Plus } from '@lucide/svelte';
  import { t } from '../i18n';

  type Props = {
    title: string;
    heading?: 'h1' | 'h2' | 'h3';
    profiles: Profile[];
    onselect: (id: string) => void;
    onadd?: () => void;
  };

  let { title, heading = 'h1', profiles, onselect, onadd }: Props = $props();
  const id = $props.id();
</script>

<section class="chanui-profiles" aria-labelledby={id}>
  <svelte:element this={heading} {id}>{title}</svelte:element>
  <ul>
    {#each profiles as profile (profile.id)}
      <li>
        <button type="button" onclick={() => onselect(profile.id)}>
          <span class="face">{#if profile.image}<img src={profile.image} alt="" />{:else}<span aria-hidden="true">{profile.name.charAt(0).toUpperCase()}</span>{/if}</span>
          <span class="name">{profile.name}{#if profile.locked}<Lock size={14} aria-hidden="true" /><span class="chanui-sr-only">, {t('lockedProfile')}</span>{/if}</span>
        </button>
      </li>
    {/each}
    {#if onadd}
      <li><button type="button" onclick={onadd}><span class="face add"><Plus size={32} aria-hidden="true" /></span><span class="name">{t('addProfile')}</span></button></li>
    {/if}
  </ul>
</section>

<style>
  .chanui-profiles {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--chanui-space-32);
    padding: var(--chanui-space-48) var(--chanui-space-16);
    background: var(--chanui-color-background);
  }
  h1, h2, h3 {
    margin: 0;
    font: var(--chanui-typography-title2);
    text-align: center;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--chanui-space-24);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--chanui-space-12);
    width: 128px;
    padding: var(--chanui-space-8);
    border: 0;
    border-radius: var(--chanui-radius-card);
    background: transparent;
    color: var(--chanui-color-text);
    cursor: pointer;
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .face {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 104px;
    height: 104px;
    border-radius: 50%;
    background: var(--chanui-color-active);
    font: var(--chanui-typography-title1);
    overflow: hidden;
    transition: translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  .add {
    border: 2px dashed var(--chanui-color-border-strong);
    background: transparent;
    color: var(--chanui-color-text-muted);
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .name {
    display: flex;
    align-items: center;
    gap: 6px;
    font: var(--chanui-typography-body-bold);
  }
  @media (hover: hover) and (pointer: fine) {
    button:hover .face {
      translate: 0 var(--chanui-motion-rules-hover-lift);
    }
  }
</style>
