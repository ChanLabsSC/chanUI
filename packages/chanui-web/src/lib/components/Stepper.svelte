<script lang="ts">
  import { Check } from '@lucide/svelte';
  import { t } from '../i18n';

  type Props = {
    label: string;
    steps: { label: string; description?: string }[];
    /** Index de l'étape en cours (les précédentes sont terminées). */
    current: number;
    orientation?: 'horizontal' | 'vertical';
  };

  let { label, steps, current, orientation = 'horizontal' }: Props = $props();
</script>

<ol class="chanui-stepper {orientation}" aria-label={label}>
  {#each steps as step, i (i)}
    {@const done = i < current}
    <li class:done class:current={i === current} aria-current={i === current ? 'step' : undefined}>
      <span class="dot" aria-hidden="true">
        {#if done}<Check size={16} />{:else}{i + 1}{/if}
      </span>
      <span class="text">
        <span class="sr">{t('step', { n: i + 1, total: steps.length })}{done ? `, ${t('stepDone')}` : ''} :</span>
        <span class="name">{step.label}</span>
        {#if step.description}<span class="desc">{step.description}</span>{/if}
      </span>
    </li>
  {/each}
</ol>

<style>
  .chanui-stepper {
    display: flex;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .vertical {
    flex-direction: column;
  }
  li {
    position: relative;
    flex: 1;
    display: flex;
    gap: var(--chanui-space-12);
    min-width: 0;
  }
  .horizontal li {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .vertical li {
    padding-bottom: var(--chanui-space-24);
  }
  /* Trait vers l'étape suivante : plein quand l'étape est terminée. */
  li:not(:last-child)::after {
    content: '';
    position: absolute;
    background: var(--chanui-color-border-strong);
    transition: background var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .horizontal li:not(:last-child)::after {
    top: 17px;
    left: calc(50% + 26px);
    right: calc(-50% + 26px);
    height: 2px;
  }
  .vertical li:not(:last-child)::after {
    top: 42px;
    bottom: 6px;
    left: 17px;
    width: 2px;
  }
  li.done::after {
    background: var(--chanui-color-accent);
  }
  .dot {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: 2px solid var(--chanui-color-border-strong);
    box-sizing: border-box;
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-bold);
    transition:
      background var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft),
      border-color var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .current .dot {
    border-color: var(--chanui-color-accent);
    color: var(--chanui-color-accent-text);
    box-shadow: 0 0 0 4px var(--chanui-color-accent-soft);
  }
  .done .dot {
    border-color: var(--chanui-color-accent);
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .vertical .text {
    padding-top: 7px;
  }
  .name {
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
  .current .name, .done .name {
    color: var(--chanui-color-text);
  }
  .current .name {
    font-weight: var(--chanui-font-weight-bold);
  }
  .desc {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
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
