<script lang="ts">
  /** One key per item, e.g. `['Ctrl', 'K']`. */
  let { keys }: { keys: string[] } = $props();
</script>

<span class="chanui-kbd">{#each keys as key, i (i)}<kbd>{key}</kbd>{/each}</span>

<style>
  .chanui-kbd {
    display: inline-flex;
    gap: 4px;
    vertical-align: middle;
  }
  kbd {
    box-sizing: border-box;
    min-width: 24px;
    padding: 2px 6px;
    border: 1px solid var(--chanui-color-border-strong);
    border-bottom-width: 2px;
    border-radius: 6px;
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text);
    font: var(--chanui-typography-mono);
    text-align: center;
    white-space: nowrap;
  }
</style>
