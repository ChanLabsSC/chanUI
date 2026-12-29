<script lang="ts">
  import { getContext, type Component, type Snippet } from 'svelte';
  import { normalize } from '../text';

  type Props = {
    label: string;
    description?: string;
    icon?: Component<any>;
    /**
     * The control. Give it the same label as the row: that label is hidden from view here (the row already
     * shows it) and names the control for screen readers.
     */
    children: Snippet;
  };

  let { label, description, icon, children }: Props = $props();
  /** Search of the surrounding SettingsPage. Hidden and not removed: the control keeps its state. */
  const search = getContext<{ query: string } | undefined>('chanui-settings');
  const hidden = $derived(!normalize(`${label} ${description ?? ''}`).includes(normalize(search?.query.trim() ?? '')));
</script>

<div class="chanui-setting" {hidden}>
  {#if icon}
    {@const Icon = icon}
    <span class="icon"><Icon size={20} aria-hidden="true" /></span>
  {/if}
  <div class="text">
    <div class="label">{label}</div>
    {#if description}<div class="description">{description}</div>{/if}
  </div>
  <div class="control">{@render children()}</div>
</div>

<style>
  .chanui-setting {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--chanui-space-8) var(--chanui-space-16);
    padding: 14px 18px;
  }
  .chanui-setting[hidden] {
    display: none;
  }
  .icon {
    display: flex;
    color: var(--chanui-color-text-muted);
  }
  .text {
    flex: 1 1 180px;
    min-width: 0;
  }
  .label {
    font: var(--chanui-typography-body-bold);
  }
  .description {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .control {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-8);
    max-width: 100%;
  }
  .control > :global(.chanui-field) {
    width: 220px;
    max-width: 100%;
  }
  .control :global(.chanui-field), .control :global(.chanui-switch) {
    position: relative;
  }
  .control :global(.chanui-field > .chanui-field-label), .control :global(.chanui-switch > span) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
