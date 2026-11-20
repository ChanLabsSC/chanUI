<script lang="ts">
  import { t } from '../i18n';

  export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
  export type LogEntry = { time: string; level: LogLevel; message: string; source?: string };
  type Props = {
    label: string;
    entries: LogEntry[];
    /** Niveaux affichés. */
    levels?: LogLevel[];
    /** Hauteur de la zone qui défile. */
    height?: string;
  };

  const ALL: LogLevel[] = ['debug', 'info', 'warn', 'error'];
  let { label, entries, levels = $bindable([...ALL]), height = '320px' }: Props = $props();
  const id = $props.id();

  const counts = $derived(Object.fromEntries(ALL.map((l) => [l, entries.filter((e) => e.level === l).length])));
  const shown = $derived(entries.filter((e) => levels.includes(e.level)));

  function toggle(level: LogLevel) {
    levels = levels.includes(level) ? levels.filter((l) => l !== level) : ALL.filter((l) => l === level || levels.includes(l));
  }
</script>

<div class="chanui-logs">
  <div class="filters" role="group" aria-label={t('logLevels')}>
    {#each ALL as level (level)}
      <button type="button" class="chip {level}" aria-pressed={levels.includes(level)} onclick={() => toggle(level)}>
        <span class="tag">{t(`log_${level}`)}</span>
        <span class="count">{counts[level]}</span>
      </button>
    {/each}
  </div>
  <!-- Zone qui défile : focusable pour défiler au clavier. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="scroll" style:height role="log" aria-labelledby="{id}-label" tabindex="0">
    <span class="sr" id="{id}-label">{label}</span>
    {#each shown as e, i (i)}
      <div class="line">
        <time>{e.time}</time>
        <span class="level {e.level}">{t(`log_${e.level}`)}</span>
        {#if e.source}<span class="source">{e.source}</span>{/if}
        <span class="msg">{e.message}</span>
      </div>
    {:else}
      <p class="empty">{t('noLogs')}</p>
    {/each}
  </div>
</div>

<style>
  .chanui-logs {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    overflow: hidden;
  }
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--chanui-space-8);
    padding: var(--chanui-space-12);
    border-bottom: 1px solid var(--chanui-color-border);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--chanui-space-8);
    height: var(--chanui-size-control-s);
    padding: 0 14px;
    border: 1px solid var(--chanui-color-border-strong);
    border-radius: var(--chanui-radius-pill);
    background: transparent;
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-label);
    cursor: pointer;
    transition:
      background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      color var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  /* Cible tactile de 44 px autour d'une puce de 36 px. */
  .chip {
    position: relative;
  }
  .chip::after {
    content: '';
    position: absolute;
    inset: -4px 0;
  }
  .chip[aria-pressed='true'] {
    border-color: transparent;
    background: var(--chip-bg);
    color: var(--chip-fg);
  }
  .chip[aria-pressed='false'] .tag {
    text-decoration: line-through;
  }
  @media (hover: hover) and (pointer: fine) {
    .chip[aria-pressed='false']:hover {
      background: var(--chanui-color-active);
    }
  }
  .chip:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .debug { --chip-bg: var(--chanui-color-active); --chip-fg: var(--chanui-color-text); }
  .info { --chip-bg: var(--chanui-color-info-background); --chip-fg: var(--chanui-color-info-text); }
  .warn { --chip-bg: var(--chanui-color-warning-background); --chip-fg: var(--chanui-color-warning-text); }
  .error { --chip-bg: var(--chanui-color-error-background); --chip-fg: var(--chanui-color-error-text); }
  .count {
    font: var(--chanui-typography-mono);
    font-variant-numeric: tabular-nums;
  }
  .scroll {
    overflow-y: auto;
    padding: var(--chanui-space-8) 0;
    background: var(--chanui-color-sunken);
    font: var(--chanui-typography-mono);
  }
  .scroll:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 var(--chanui-size-focus-ring-width) var(--chanui-color-accent);
  }
  .line {
    display: flex;
    gap: var(--chanui-space-12);
    align-items: baseline;
    padding: 3px var(--chanui-space-16);
  }
  time, .source {
    flex: none;
    color: var(--chanui-color-text-muted);
  }
  .level {
    flex: none;
    width: 7ch;
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chip-fg);
  }
  .level.debug { color: var(--chanui-color-text-muted); }
  .msg {
    min-width: 0;
    overflow-wrap: anywhere;
    color: var(--chanui-color-text);
  }
  .empty {
    margin: 0;
    padding: var(--chanui-space-24);
    text-align: center;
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
