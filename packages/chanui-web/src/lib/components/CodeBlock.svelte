<script lang="ts">
  import { highlight } from '../code';
  import CopyButton from './CopyButton.svelte';

  type Props = {
    code: string;
    /** File name or language, written above the code. */
    title: string;
    /** Comments start with `#` (shell, YAML, Python, TOML) instead of `//`. */
    hash?: boolean;
    lineNumbers?: boolean;
  };

  let { code, title, hash = false, lineNumbers = false }: Props = $props();
  const lines = $derived(highlight(code, hash));
</script>

<figure class="chanui-code" class:numbered={lineNumbers}>
  <figcaption>{title}<CopyButton text={code} /></figcaption>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <pre tabindex="0" role="region" aria-label={title}><code>{#each lines as line, i (i)}<span class="line">{#each line as span}<span class={span.kind}>{span.text}</span>{/each}{'\n'}</span>{/each}</code></pre>
</figure>

<style>
  .chanui-code {
    margin: 0;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
    overflow: hidden;
  }
  figcaption {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--chanui-space-8);
    padding: 6px 8px 6px 16px;
    border-bottom: 1px solid var(--chanui-color-border);
    font: var(--chanui-typography-label);
    color: var(--chanui-color-text-muted);
  }
  pre {
    margin: 0;
    padding: 14px 16px;
    background: var(--chanui-color-sunken);
    font: var(--chanui-typography-mono);
    line-height: 1.7;
    tab-size: 2;
    overflow-x: auto;
  }
  pre:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--chanui-color-accent);
  }
  code {
    font: inherit;
    counter-reset: line;
  }
  .numbered .line::before {
    counter-increment: line;
    content: counter(line);
    display: inline-block;
    width: 3ch;
    margin-right: 2ch;
    text-align: right;
    color: var(--chanui-color-text-muted);
  }
  .comment { color: var(--chanui-color-text-muted); }
  .string { color: var(--chanui-color-success-text); }
  .number { color: var(--chanui-color-info-text); }
  .keyword { color: var(--chanui-color-accent-text); }
</style>
