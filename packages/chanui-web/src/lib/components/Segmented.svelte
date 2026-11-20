<script lang="ts">
  import { rovingKeydown } from '../keyboard';

  type Option = { value: string; label: string };
  let { options, value = $bindable(options[0]?.value), label }: { options: Option[]; value?: string; label: string } = $props();

  let group: HTMLElement;
  let pill = $state({ left: 0, width: 0 });
  let ready = $state(false);
  // Une seule pastille glisse sous l'option choisie (pas deux fondus qui se croisent).
  $effect(() => {
    value;
    const el = group.querySelector<HTMLElement>('[aria-checked="true"]');
    if (el) pill = { left: el.offsetLeft, width: el.offsetWidth };
    if (!ready) requestAnimationFrame(() => (ready = true));
  });
</script>

<div bind:this={group} class="chanui-segmented" role="radiogroup" aria-label={label} tabindex="-1"
  onkeydown={(e) => rovingKeydown(e, options.length, options.findIndex((o) => o.value === value), (i) => (value = options[i].value))}>
  <span class="pill" class:ready style:translate="{pill.left}px 0" style:width="{pill.width}px" aria-hidden="true"></span>
  {#each options as option (option.value)}
    <button type="button" role="radio" aria-checked={option.value === value} tabindex={option.value === value ? 0 : -1}
      onclick={() => (value = option.value)}>{option.label}</button>
  {/each}
</div>

<style>
  .chanui-segmented {
    position: relative;
    display: inline-flex;
    align-self: flex-start;
    padding: 4px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-active);
  }
  .pill {
    position: absolute;
    top: 4px;
    left: 0;
    height: var(--chanui-size-control-s);
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-surface);
    box-shadow: var(--chanui-shadow-card);
  }
  /* Pas de glissement au premier affichage, seulement aux changements. */
  .ready {
    transition:
      translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter),
      width var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  button {
    position: relative;
    height: var(--chanui-size-control-s);
    padding: 0 18px;
    border: 0;
    border-radius: var(--chanui-radius-pill);
    background: transparent;
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-bold);
    cursor: pointer;
    transition: color var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  @media (hover: hover) and (pointer: fine) {
    button:hover {
      color: var(--chanui-color-text);
    }
  }
  [aria-checked='true'] {
    color: var(--chanui-color-text);
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
</style>
