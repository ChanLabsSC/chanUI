<script lang="ts">
  import { Paperclip, SendHorizontal, X } from '@lucide/svelte';
  import { t } from '../i18n';
  import Button from './Button.svelte';

  type Props = {
    /** Accessible name, e.g. “Message to Mira”. */
    label: string;
    value?: string;
    files?: File[];
    placeholder?: string;
    /** The text comes trimmed. Return `false`, or throw, to keep the message in the field. */
    onsend: (text: string, files: File[]) => void | boolean | Promise<void | boolean>;
    /** Shows the paper clip; pasted files are taken too. */
    attachments?: boolean;
    /** Accepted files, as in `<input type="file">`. */
    accept?: string;
    /** Names of the people writing. */
    typing?: string[];
    disabled?: boolean;
  };

  let {
    label, value = $bindable(''), files = $bindable([]), placeholder = t('writeMessage'), onsend, attachments = false, accept, typing = [], disabled = false,
  }: Props = $props();
  let field: HTMLTextAreaElement;
  let picker = $state<HTMLInputElement>();
  let sending = $state(false);
  const empty = $derived(!value.trim() && !files.length);
  const who = $derived(!typing.length ? '' : typing.length > 2 ? t('typing_many') : t(typing.length === 2 ? 'typing_two' : 'typing_one', { a: typing[0], b: typing[1] }));

  // Grows with the text, up to the max-height of the style.
  $effect(() => {
    value;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
  });

  async function send() {
    if (empty || sending || disabled) return;
    sending = true;
    try {
      if ((await onsend(value.trim(), files)) !== false) {
        value = '';
        files = [];
      }
    } finally {
      sending = false;
      field.focus();
    }
  }
  function onkeydown(e: KeyboardEvent) {
    // On a phone, Enter starts a new line: the button sends. `isComposing`: Enter validates a Japanese or Chinese word.
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || matchMedia('(pointer: coarse)').matches) return;
    e.preventDefault();
    send();
  }
  function onpaste(e: ClipboardEvent) {
    const pasted = [...(e.clipboardData?.files ?? [])];
    if (!attachments || !pasted.length) return;
    e.preventDefault();
    files = [...files, ...pasted];
  }
  function pick() {
    files = [...files, ...(picker!.files ?? [])];
    // Lets the same file be picked again.
    picker!.value = '';
    field.focus();
  }
</script>

<form class="chanui-composer" onsubmit={(e) => { e.preventDefault(); send(); }}>
  <span class="typing" role="status">{who}</span>
  <div class="box" class:disabled>
    {#if files.length}
      <ul>
        {#each files as file, i (file)}
          <li>
            <span>{file.name}</span>
            <button type="button" aria-label={t('removeFile', { name: file.name })} onclick={() => { files = files.filter((_, k) => k !== i); field.focus(); }}><X size={14} aria-hidden="true" /></button>
          </li>
        {/each}
      </ul>
    {/if}
    <div class="line">
      {#if attachments}
        <input bind:this={picker} type="file" multiple {accept} hidden onchange={pick} />
        <Button variant="ghost" size="s" icon={Paperclip} label={t('attachFiles')} {disabled} onclick={() => picker!.click()} />
      {/if}
      <textarea bind:this={field} bind:value rows="1" aria-label={label} {placeholder} {disabled} readonly={sending} {onkeydown} {onpaste}></textarea>
      <Button type="submit" size="s" icon={SendHorizontal} label={t('send')} loading={sending} disabled={empty || disabled} />
    </div>
  </div>
</form>

<style>
  .chanui-composer {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-4);
  }
  /* Always takes its line, so the field does not jump when someone starts writing. */
  .typing {
    min-height: 1.4em;
    padding: 0 var(--chanui-space-12);
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .box {
    padding: 6px;
    border: 1px solid var(--chanui-color-border-strong);
    border-radius: var(--chanui-radius-window);
    background: var(--chanui-color-input);
    transition:
      border-color var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      box-shadow var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .box:has(textarea:focus-visible) {
    border-color: var(--chanui-color-accent);
    box-shadow: 0 0 0 3px var(--chanui-color-accent-soft);
  }
  .disabled {
    opacity: 0.5;
  }
  .line {
    display: flex;
    align-items: flex-end;
    gap: var(--chanui-space-4);
  }
  .line > :global(button) {
    flex: none;
  }
  textarea {
    flex: 1;
    min-width: 0;
    max-height: 160px;
    box-sizing: border-box;
    padding: calc((var(--chanui-size-control-s) - 1.5em) / 2) var(--chanui-space-8);
    border: 0;
    background: transparent;
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body);
    resize: none;
    outline: none;
  }
  textarea::placeholder {
    color: var(--chanui-color-text-muted);
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 2px 2px 8px;
    list-style: none;
  }
  li {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    max-width: 100%;
    box-sizing: border-box;
    height: 32px;
    padding-left: 12px;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-active);
    font: var(--chanui-typography-label);
  }
  li span {
    max-width: 220px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  li button {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    margin-right: 2px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }
  /* 44 px target around the small button. */
  li button::after {
    content: '';
    position: absolute;
    inset: -8px;
  }
  li button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  @media (hover: hover) and (pointer: fine) {
    li button:hover {
      background: var(--chanui-color-surface);
    }
  }
</style>
