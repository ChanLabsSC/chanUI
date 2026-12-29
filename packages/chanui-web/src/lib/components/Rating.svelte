<script lang="ts">
  import { Star } from '@lucide/svelte';
  import { t } from '../i18n';

  type Props = {
    label: string;
    /** 0: not rated. */
    value?: number;
    max?: number;
    readonly?: boolean;
    onchange?: (value: number) => void;
  };

  let { label, value = $bindable(0), max = 5, readonly = false, onchange }: Props = $props();
  const id = $props.id();
  const stars = $derived(Array.from({ length: max }, (_, i) => i + 1));

  function set(n: number) {
    value = n;
    onchange?.(n);
  }
</script>

{#if readonly}
  <span class="chanui-rating" role="img" aria-label="{label}: {value ? t('ratingOf', { n: value, total: max }) : t('noRating')}">
    {#each stars as n (n)}<span class="star" class:on={n <= value}><Star size={18} aria-hidden="true" /></span>{/each}
  </span>
{:else}
  <fieldset class="chanui-rating">
    <legend class="chanui-sr-only">{label}</legend>
    {#each stars as n (n)}
      <label class="star" class:on={n <= value}>
        <!-- A click on the current star removes the rating. -->
        <input type="radio" name={id} value={n} checked={n === value} aria-label={t('ratingOf', { n, total: max })}
          onchange={() => set(n)} onclick={() => n === value && set(0)}
          onkeydown={(e) => (e.key === 'Delete' || e.key === 'Backspace') && set(0)} />
        <Star size={22} aria-hidden="true" />
      </label>
    {/each}
  </fieldset>
{/if}

<style>
  .chanui-rating {
    display: inline-flex;
    margin: 0;
    padding: 0;
    border: 0;
  }
  .star {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--chanui-color-text-muted);
  }
  .on {
    color: var(--chanui-color-accent);
  }
  .on > :global(svg) {
    fill: currentColor;
  }
  label {
    width: 36px;
    height: var(--chanui-size-touch-min);
    border-radius: var(--chanui-radius-field);
    cursor: pointer;
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: inherit;
  }
  label:has(:focus-visible) {
    box-shadow: inset 0 0 0 2px var(--chanui-color-accent);
  }
  @media (hover: hover) and (pointer: fine) {
    fieldset:hover label:not(:hover ~ label) {
      color: var(--chanui-color-accent);
    }
  }
</style>
