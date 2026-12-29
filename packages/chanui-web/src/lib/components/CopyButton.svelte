<script lang="ts">
  // Shared by CopyField and CodeBlock: the icon turns into a check for two seconds.
  import { Check, Copy } from '@lucide/svelte';
  import { copyText } from '../clipboard';
  import { t } from '../i18n';
  import Button from './Button.svelte';

  let { text }: { text: string } = $props();
  let done = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy() {
    done = await copyText(text);
    clearTimeout(timer);
    timer = setTimeout(() => (done = false), 2000);
  }
  $effect(() => () => clearTimeout(timer));
</script>

<Button variant="ghost" size="s" icon={done ? Check : Copy} label={t('copy')} onclick={copy} />
<span class="chanui-sr-only" role="status">{done ? t('copied') : ''}</span>
