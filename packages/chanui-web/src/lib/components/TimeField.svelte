<script lang="ts">
  import { Clock } from '@lucide/svelte';
  import { t } from '../i18n';

  type Props = {
    label: string;
    /** « HH:MM », sur 24 h. */
    value?: string;
    /** Pas des minutes aux flèches. */
    minuteStep?: number;
    help?: string;
    disabled?: boolean;
  };

  let { label, value = $bindable('09:00'), minuteStep = 5, help, disabled = false }: Props = $props();
  const id = $props.id();

  const parts = $derived(value.split(':').map(Number));
  const pad = (n: number) => String(n).padStart(2, '0');
  // Saisie de chiffres : deux chiffres tapés à la suite remplissent la case.
  let typed = '';

  function set(h: number, m: number) {
    value = `${pad(((h % 24) + 24) % 24)}:${pad(((m % 60) + 60) % 60)}`;
  }
  function onKey(e: KeyboardEvent, part: 0 | 1) {
    const [h, m] = parts;
    const delta = part === 0 ? 1 : minuteStep;
    const max = part === 0 ? 23 : 59;
    const cur = part === 0 ? h : m;
    const apply = (n: number) => (part === 0 ? set(n, m) : set(h, n));
    if (e.key === 'ArrowUp') apply(cur + delta);
    else if (e.key === 'ArrowDown') apply(cur - delta);
    else if (e.key === 'PageUp') apply(cur + delta * (part === 0 ? 6 : 3));
    else if (e.key === 'PageDown') apply(cur - delta * (part === 0 ? 6 : 3));
    else if (e.key === 'Home') apply(0);
    else if (e.key === 'End') apply(max);
    else if (/^\d$/.test(e.key)) {
      typed = (typed + e.key).slice(-2);
      apply(Math.min(max, Number(typed)));
      if (typed.length === 2) {
        typed = '';
        if (part === 0) (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>('[data-part="1"]')?.focus();
      }
    } else return;
    e.preventDefault();
  }
</script>

<div class="chanui-field">
  <span class="chanui-field-label" id="{id}-label">{label}</span>
  <div class="chanui-control box" class:disabled role="group" aria-labelledby="{id}-label"
    aria-describedby={help ? `${id}-help` : undefined}>
    {#each [0, 1] as const as part (part)}
      {#if part === 1}<span aria-hidden="true">:</span>{/if}
      <span class="seg" data-part={part} role="spinbutton" tabindex={disabled ? -1 : 0}
        aria-label={t(part === 0 ? 'hours' : 'minutes')} aria-valuemin={0} aria-valuemax={part === 0 ? 23 : 59}
        aria-valuenow={parts[part]} aria-disabled={disabled || undefined}
        onkeydown={(e) => !disabled && onKey(e, part)} onblur={() => (typed = '')}>{pad(parts[part])}</span>
    {/each}
    <span class="icon"><Clock size={18} aria-hidden="true" /></span>
  </div>
  {#if help}<span class="chanui-field-help" id="{id}-help">{help}</span>{/if}
</div>

<style>
  .box {
    display: flex;
    align-items: center;
    gap: 2px;
    width: auto;
    font: var(--chanui-typography-body);
    font-variant-numeric: tabular-nums;
  }
  .box:focus-within {
    border-color: var(--chanui-color-accent);
    box-shadow: 0 0 0 3px var(--chanui-color-accent-soft);
  }
  .seg {
    padding: 4px 6px;
    border-radius: 8px;
    cursor: text;
    outline: none;
  }
  .seg:focus {
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
  }
  .icon {
    display: flex;
    margin-left: auto;
    color: var(--chanui-color-text-muted);
  }
  .disabled {
    opacity: 0.5;
  }
</style>
