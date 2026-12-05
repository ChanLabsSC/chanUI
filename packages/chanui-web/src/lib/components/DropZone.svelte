<script lang="ts">
  import { CircleCheck, CircleX, File as FileIcon, Upload as UploadIcon, X } from '@lucide/svelte';
  import { t } from '../i18n';
  import ProgressBar from './ProgressBar.svelte';

  export type Upload = {
    id: string;
    name: string;
    /** Taille en octets. */
    size: number;
    /** 0 à 100 pendant l'envoi. */
    progress: number;
    error?: string;
  };
  type Props = {
    label: string;
    /** Types acceptés, comme l'attribut `accept` (ex. « image/* »). */
    accept?: string;
    multiple?: boolean;
    help?: string;
    disabled?: boolean;
    /** Fichiers à afficher sous la zone, avec leur progression. */
    uploads?: Upload[];
    onfiles: (files: File[]) => void;
    onremove?: (id: string) => void;
  };

  let { label, accept, multiple = true, help, disabled = false, uploads = [], onfiles, onremove }: Props = $props();
  const id = $props.id();
  let over = $state(false);
  let depth = 0;

  function take(list: FileList | null | undefined) {
    const files = [...(list ?? [])];
    if (files.length) onfiles(multiple ? files : files.slice(0, 1));
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    depth = 0;
    over = false;
    if (!disabled) take(e.dataTransfer?.files);
  }
  function size(n: number) {
    const units = t('sizeUnits').split(',');
    let i = 0;
    while (n >= 1024 && i < units.length - 1) {
      n /= 1024;
      i++;
    }
    return `${n.toLocaleString(t('locale'), { maximumFractionDigits: i ? 1 : 0 })} ${units[i]}`;
  }
</script>

<div class="chanui-dropzone">
  <!-- Le vrai champ fichier couvre la zone : clic, Entrée, Espace et lecteurs d'écran fonctionnent comme d'habitude. -->
  <label class="zone" class:over class:disabled
    ondragenter={(e) => { e.preventDefault(); depth++; over = !disabled; }}
    ondragover={(e) => e.preventDefault()}
    ondragleave={() => { depth = Math.max(0, depth - 1); if (!depth) over = false; }}
    ondrop={onDrop}>
    <input type="file" {accept} {multiple} {disabled} aria-describedby={help ? `${id}-help` : undefined}
      onchange={(e) => { take(e.currentTarget.files); e.currentTarget.value = ''; }} />
    <span class="pill"><UploadIcon size={22} aria-hidden="true" /></span>
    <span class="title">{label}</span>
    <span class="hint">{t('dropHere')} <span class="browse">{t('browse')}</span></span>
    {#if help}<span class="help" id="{id}-help">{help}</span>{/if}
  </label>

  {#if uploads.length}
    <ul class="files">
      {#each uploads as u (u.id)}
        <li>
          <span class="icon" class:done={u.progress >= 100 && !u.error} class:failed={u.error}>
            {#if u.error}<CircleX size={18} aria-hidden="true" />
            {:else if u.progress >= 100}<CircleCheck size={18} aria-hidden="true" />
            {:else}<FileIcon size={18} aria-hidden="true" />{/if}
          </span>
          <div class="main">
            <div class="line">
              <span class="name">{u.name}</span>
              <span class="size">{u.error ? t('uploadFailed') : u.progress >= 100 ? t('uploadDone') : size(u.size)}</span>
            </div>
            {#if u.error}
              <span class="error">{u.error}</span>
            {:else if u.progress < 100}
              <ProgressBar label={u.name} value={u.progress} compact />
            {/if}
          </div>
          {#if onremove}
            <button type="button" class="remove" aria-label={t('removeFile', { name: u.name })} onclick={() => onremove(u.id)}>
              <X size={16} aria-hidden="true" />
            </button>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .chanui-dropzone {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-12);
  }
  .zone {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: var(--chanui-space-32) var(--chanui-space-24);
    border: 2px dashed var(--chanui-color-border-strong);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-sunken);
    text-align: center;
    cursor: pointer;
    transition:
      border-color var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft),
      background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: inherit;
  }
  /* Le survol de fichiers prime : bordure et fond d'accent. */
  .over {
    border-color: var(--chanui-color-accent);
    background: var(--chanui-color-accent-soft);
  }
  @media (hover: hover) and (pointer: fine) {
    .zone:hover:not(.disabled) {
      border-color: var(--chanui-color-text-muted);
    }
    .zone.over:hover {
      border-color: var(--chanui-color-accent);
    }
  }
  .zone:has(input:focus-visible) {
    border-color: var(--chanui-color-accent);
    box-shadow: var(--chanui-focus-ring);
  }
  .disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .pill {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    margin-bottom: 6px;
    border-radius: 50%;
    background: var(--chanui-color-accent-soft);
    color: var(--chanui-color-accent-text);
    transition: translate var(--chanui-motion-duration-base) var(--chanui-motion-easing-enter);
  }
  .over .pill {
    translate: 0 var(--chanui-motion-rules-hover-lift);
  }
  .title {
    font: var(--chanui-typography-body-bold);
  }
  .hint, .help {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .browse {
    color: var(--chanui-color-accent-text);
    font-weight: var(--chanui-font-weight-bold);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .files {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-8);
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-12);
    padding: 10px 12px;
    border: 1px solid var(--chanui-color-border);
    border-radius: 16px;
    background: var(--chanui-color-surface);
  }
  .icon {
    flex: none;
    display: flex;
    color: var(--chanui-color-text-muted);
  }
  .icon.done { color: var(--chanui-color-success-text); }
  .icon.failed { color: var(--chanui-color-error-text); }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .line {
    display: flex;
    gap: var(--chanui-space-12);
    font: var(--chanui-typography-label);
  }
  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .size {
    flex: none;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .error {
    font: var(--chanui-typography-small);
    color: var(--chanui-color-danger-text);
  }
  .remove {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    margin: -8px -8px -8px 0;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--chanui-color-text-muted);
    cursor: pointer;
  }
  @media (hover: hover) and (pointer: fine) {
    .remove:hover { background: var(--chanui-color-active); }
  }
  .remove:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
</style>
