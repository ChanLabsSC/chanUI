<script lang="ts">
  import { CircleQuestionMark, TriangleAlert } from '@lucide/svelte';
  import { answer, pending } from '../confirm.svelte';
  import { t } from '../i18n';
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';
  import TextField from './TextField.svelte';

  // Place it once near the root of the app, like Toaster; then call confirm().
  const current = $derived(pending.current);
  let typed = $state('');
  $effect(() => {
    current;
    typed = '';
  });
  const ready = $derived(!current?.requiredText || typed.trim() === current.requiredText);
</script>

{#if current}
  <Modal bind:open={() => true, (open) => { if (!open) answer(false); }} title={current.title} description={current.description}
    icon={current.danger ? TriangleAlert : CircleQuestionMark} tone={current.danger ? 'error' : 'info'}>
    {#if current.requiredText}
      <form class="typed" onsubmit={(e) => { e.preventDefault(); if (ready) answer(true); }}>
        <TextField label={t('typeToConfirm', { text: current.requiredText })} bind:value={typed} autocomplete="off" spellcheck="false" />
      </form>
    {/if}
    {#snippet actions()}
      <Button variant="secondary" onclick={() => answer(false)}>{current.cancelLabel ?? t('cancel')}</Button>
      <Button variant={current.danger ? 'danger' : 'primary'} disabled={!ready} onclick={() => answer(true)}>{current.confirmLabel}</Button>
    {/snippet}
  </Modal>
{/if}

<style>
  .typed {
    margin-top: var(--chanui-space-16);
  }
</style>
