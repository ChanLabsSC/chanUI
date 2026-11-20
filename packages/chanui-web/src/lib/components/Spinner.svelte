<script lang="ts">
  import { t } from '../i18n';

  let { size = 18, label = t('loading') }: { size?: number; label?: string | null } = $props();
</script>

<svg class="chanui-spinner" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2.5" stroke-linecap="round" role={label ? 'img' : undefined} aria-label={label ?? undefined}
  aria-hidden={label ? undefined : 'true'}>
  <circle cx="12" cy="12" r="9" opacity="0.25" />
  <path d="M21 12a9 9 0 0 0-9-9" />
</svg>

<style>
  .chanui-spinner {
    flex: none;
    animation: chanui-spin 900ms linear infinite;
  }
</style>
