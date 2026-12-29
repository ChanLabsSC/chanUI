<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { t } from '../i18n';
  import Button from './Button.svelte';
  import Menu, { type MenuItem } from './Menu.svelte';

  type Props = {
    /** Main action, the one most people want. */
    onclick: () => void;
    children: Snippet;
    icon?: Component<any>;
    /** The other ways to do it. */
    items: MenuItem[];
    /** Name of the arrow button. */
    menuLabel?: string;
    variant?: 'primary' | 'secondary' | 'danger';
    loading?: boolean;
    disabled?: boolean;
    align?: 'start' | 'end';
  };

  let { onclick, children, icon, items, menuLabel = t('moreActions'), variant = 'primary', loading = false, disabled = false, align = 'end' }: Props = $props();
</script>

<div class="chanui-split-button {variant}">
  <Button {variant} {icon} {loading} {disabled} {onclick}>{@render children()}</Button>
  <Menu label={menuLabel} {items} {align}>
    {#snippet trigger(props)}<Button {...props} {variant} icon={ChevronDown} label={menuLabel} disabled={disabled || loading} />{/snippet}
  </Menu>
</div>

<style>
  .chanui-split-button {
    display: inline-flex;
    gap: 1px;
  }
  .chanui-split-button > :global(.chanui-btn) {
    padding-right: var(--chanui-space-16);
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }
  .chanui-split-button > :global(.chanui-menu > .chanui-btn) {
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }
  /* Both halves already have a border: one is enough. */
  .secondary {
    gap: 0;
  }
  .secondary > :global(.chanui-menu > .chanui-btn) {
    margin-left: -1px;
  }
  .chanui-split-button :global(.chanui-btn:focus-visible) {
    position: relative;
    z-index: 1;
  }
</style>
