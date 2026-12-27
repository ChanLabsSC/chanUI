<script lang="ts" generics="T extends Record<string, unknown>">
  import { onMount, tick, untrack, type Snippet } from 'svelte';
  import { t } from '../i18n';
  import Alert from './Alert.svelte';
  import Button from './Button.svelte';

  type Errors = Partial<Record<keyof T & string, string>>;
  type State = { errors: Errors; submitting: boolean; dirty: boolean };
  type Props = {
    /** Values of the form; bind the fields to it. */
    values: T;
    /** Message per invalid field, keyed like `values`. Runs on submit, then on every change. */
    validate?: (values: T) => Errors;
    /** Saves. Return messages per field for errors found by the server, or throw: the message is shown above the buttons. */
    onsubmit: (values: T) => void | Errors | Promise<void | Errors>;
    submitLabel?: string;
    /** Asks before the page closes with unsaved changes. */
    warnUnsaved?: boolean;
    /** `true` while there are unsaved changes: read it in your router to ask before leaving. */
    dirty?: boolean;
    /** Fields. Give each one `name` (its key in `values`) and `error={errors.key}`. */
    children: Snippet<[State]>;
  };

  let {
    values = $bindable(), validate, onsubmit, submitLabel, warnUnsaved = true, dirty = $bindable(false), children,
  }: Props = $props();
  const id = $props.id();
  let form: HTMLFormElement;
  let summary = $state<HTMLElement>();
  let saved = $state.raw(untrack(() => $state.snapshot(values) as T));
  let tried = $state(false);
  let submitting = $state(false);
  let failure = $state('');
  /** Server messages, each dropped once its field changes. */
  let remote = $state.raw<{ errors: Errors; at: T }>();

  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const changed = $derived(!same($state.snapshot(values), saved));
  $effect(() => {
    dirty = changed;
  });
  const errors = $derived.by(() => {
    const now = $state.snapshot(values) as T;
    const refused = Object.entries(remote?.errors ?? {}).filter(([key]) => same(now[key], remote!.at[key]));
    return { ...Object.fromEntries(refused), ...(tried && clean(validate?.(values))) } as Errors;
  });
  const messages = $derived(Object.entries(errors) as [string, string][]);

  function clean(found: Errors | void): Errors {
    return Object.fromEntries(Object.entries(found ?? {}).filter(([, message]) => message)) as Errors;
  }

  function goTo(key: string) {
    const named = [...form.elements].find((el) => (el as HTMLInputElement).name === key) as HTMLInputElement | undefined;
    // Select and Combobox send their value through a hidden field: focus the visible control next to it.
    const target = named?.type === 'hidden' ? named.closest('.chanui-field')?.querySelector<HTMLElement>('.chanui-field-box :is([role="combobox"], input)') : named;
    target?.focus();
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (submitting) return;
    tried = true;
    failure = '';
    remote = undefined;
    if (Object.keys(clean(validate?.(values))).length) return showErrors();
    submitting = true;
    const sent = $state.snapshot(values) as T;
    try {
      const refused = clean((await onsubmit(sent)) as Errors | void);
      if (Object.keys(refused).length) {
        remote = { errors: refused, at: sent };
        await showErrors();
      } else {
        saved = sent;
        tried = false;
      }
    } catch (error) {
      failure = error instanceof Error ? error.message : String(error);
    } finally {
      submitting = false;
    }
  }

  async function showErrors() {
    await tick();
    summary?.focus();
  }

  function discard() {
    values = structuredClone(saved);
    tried = false;
    failure = '';
    remote = undefined;
  }

  onMount(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (warnUnsaved && changed) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  });
</script>

<form bind:this={form} class="chanui-form" novalidate aria-busy={submitting || undefined} onsubmit={submit}>
  {#if messages.length}
    <div bind:this={summary} class="summary" role="group" tabindex="-1" aria-labelledby="{id}-errors">
      <div class="title" id="{id}-errors">{t('formErrors')}</div>
      <ul>
        {#each messages as [key, message] (key)}
          <li><button type="button" onclick={() => goTo(key)}>{message}</button></li>
        {/each}
      </ul>
    </div>
  {/if}
  {@render children({ errors, submitting, dirty: changed })}
  {#if failure}<Alert tone="error" live title={t('formFailed')}>{failure}</Alert>{/if}
  <div class="actions">
    <span class="state" role="status">{changed && !submitting ? t('unsavedChanges') : ''}</span>
    {#if changed}<Button variant="ghost" disabled={submitting} onclick={discard}>{t('discard')}</Button>{/if}
    <Button type="submit" loading={submitting}>{submitLabel ?? t('save')}</Button>
  </div>
</form>

<style>
  .chanui-form {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-16);
  }
  .summary {
    padding: 14px var(--chanui-space-16);
    border-radius: 16px;
    background: var(--chanui-color-error-background);
    color: var(--chanui-color-error-text);
  }
  .summary:focus-visible, .summary button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .title {
    font: var(--chanui-typography-body-bold);
  }
  ul {
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
  }
  .summary button {
    min-height: 32px;
    padding: 0;
    border: 0;
    border-radius: var(--chanui-radius-field);
    background: transparent;
    color: inherit;
    font: var(--chanui-typography-label);
    text-align: left;
    text-decoration: underline;
    cursor: pointer;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--chanui-space-12);
  }
  .state {
    flex: 1;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
</style>
