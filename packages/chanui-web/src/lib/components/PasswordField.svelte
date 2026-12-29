<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { Eye, EyeOff } from '@lucide/svelte';
  import { t } from '../i18n';
  import Button from './Button.svelte';
  import TextField from './TextField.svelte';

  /** `autocomplete`: `current-password` to sign in (default), `new-password` to choose one. */
  type Props = Omit<ComponentProps<typeof TextField>, 'type' | 'end'>;
  let { value = $bindable(''), autocomplete = 'current-password', disabled, ...rest }: Props = $props();
  let shown = $state(false);
</script>

<TextField {...rest} {autocomplete} {disabled} type={shown ? 'text' : 'password'} spellcheck={false} autocapitalize="off" bind:value>
  {#snippet end()}
    <Button variant="ghost" size="s" icon={shown ? EyeOff : Eye} label={shown ? t('hidePassword') : t('showPassword')} {disabled} onclick={() => (shown = !shown)} />
  {/snippet}
</TextField>
