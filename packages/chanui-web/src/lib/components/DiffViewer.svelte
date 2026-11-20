<script lang="ts">
  import { t } from '../i18n';
  import { diffLines } from '../data';

  type Props = {
    /** Nom du fichier comparé. */
    label: string;
    before: string;
    after: string;
  };

  let { label, before, after }: Props = $props();
  const lines = $derived(diffLines(before, after));
  const added = $derived(lines.filter((l) => l.kind === 'add').length);
  const removed = $derived(lines.filter((l) => l.kind === 'del').length);
</script>

<figure class="chanui-diff">
  <figcaption>
    <span class="file">{label}</span>
    <span class="stats">
      <span aria-hidden="true"><span class="plus">+{added}</span> <span class="minus">−{removed}</span></span>
      <span class="sr">{t('diffSummary', { added, removed })}</span>
    </span>
  </figcaption>
  <!-- Zone qui défile : focusable pour défiler au clavier. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="scroll" tabindex="0" role="group" aria-label={label}>
    <table>
      <tbody>
        {#each lines as line, i (i)}
          <tr class={line.kind}>
            <td class="num" aria-hidden="true">{line.old ?? ''}</td>
            <td class="num" aria-hidden="true">{line.new ?? ''}</td>
            <!-- Le signe porte l'état : la couleur ne fait que le souligner. -->
            <td class="sign">
              <span aria-hidden="true">{line.kind === 'add' ? '+' : line.kind === 'del' ? '−' : ' '}</span>
              {#if line.kind !== 'same'}<span class="sr">{line.kind === 'add' ? t('diffAdded') : t('diffRemoved')}</span>{/if}
            </td>
            <td class="code">{line.text || ' '}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</figure>

<style>
  .chanui-diff {
    margin: 0;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    overflow: hidden;
  }
  figcaption {
    display: flex;
    justify-content: space-between;
    gap: var(--chanui-space-12);
    padding: 12px var(--chanui-space-16);
    border-bottom: 1px solid var(--chanui-color-border);
    font: var(--chanui-typography-label);
  }
  .file {
    font: var(--chanui-typography-mono);
    font-size: 13px;
    overflow-wrap: anywhere;
  }
  .stats {
    flex: none;
    font: var(--chanui-typography-mono);
    font-weight: var(--chanui-font-weight-bold);
  }
  .plus { color: var(--chanui-color-success-text); }
  .minus { color: var(--chanui-color-error-text); }
  .scroll {
    overflow-x: auto;
  }
  .scroll:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 var(--chanui-size-focus-ring-width) var(--chanui-color-accent);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font: var(--chanui-typography-mono);
  }
  td {
    padding: 1px 0;
    vertical-align: top;
  }
  .num {
    width: 1%;
    padding: 1px 10px;
    text-align: right;
    color: var(--chanui-color-text-muted);
    user-select: none;
    font-variant-numeric: tabular-nums;
  }
  .sign {
    width: 1%;
    padding: 1px 8px 1px 4px;
    font-weight: var(--chanui-font-weight-bold);
    user-select: none;
  }
  .code {
    padding-right: var(--chanui-space-16);
    white-space: pre;
    color: var(--chanui-color-text);
  }
  .add { background: var(--chanui-color-success-background); }
  .add .sign { color: var(--chanui-color-success-text); }
  .del { background: var(--chanui-color-error-background); }
  .del .sign { color: var(--chanui-color-error-text); }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
