<script lang="ts" module>
  export type ShortcutGroup = { label: string; items: { label: string; keys: string[] }[] };
</script>

<script lang="ts">
  import { t } from '../i18n';
  import Drawer from './Drawer.svelte';
  import Kbd from './Kbd.svelte';

  /** Opens with “?”, except while typing. */
  let { open = $bindable(false), groups }: { open?: boolean; groups: ShortcutGroup[] } = $props();

  function onkeydown(e: KeyboardEvent) {
    const target = e.target as HTMLElement;
    if (e.key !== '?' || e.defaultPrevented || target.isContentEditable || target.closest?.('input, textarea, select, dialog')) return;
    e.preventDefault();
    open = true;
  }
</script>

<svelte:window {onkeydown} />

<Drawer bind:open title={t('keyboardShortcuts')}>
  {#each groups as group (group.label)}
    <h3>{group.label}</h3>
    <dl>{#each group.items as item (item.label)}<div><dt>{item.label}</dt><dd><Kbd keys={item.keys} /></dd></div>{/each}</dl>
  {/each}
</Drawer>

<style>
  h3 {
    margin: var(--chanui-space-16) 0 4px;
    font: var(--chanui-typography-small);
    font-weight: var(--chanui-font-weight-bold);
    color: var(--chanui-color-text-muted);
  }
  h3:first-child {
    margin-top: 0;
  }
  dl {
    margin: 0;
  }
  dl div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--chanui-space-16);
    min-height: 36px;
  }
  dt {
    font: var(--chanui-typography-label);
  }
  dd {
    margin: 0;
  }
</style>
