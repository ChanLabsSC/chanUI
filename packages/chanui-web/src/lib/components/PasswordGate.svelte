<script lang="ts">
  import { tick, type ComponentProps } from 'svelte';
  import { t } from '../i18n';
  import Button from './Button.svelte';
  import PasswordField from './PasswordField.svelte';
  import WelcomeScreen from './WelcomeScreen.svelte';

  type Props = Omit<ComponentProps<typeof WelcomeScreen>, 'title' | 'children'> & {
    title?: string;
    /**
     * Ask your server, then show the service if it accepts. Return `false` for a wrong password, or throw:
     * the message is shown under the field. This screen protects nothing by itself.
     */
    onunlock: (password: string) => boolean | Promise<boolean>;
  };

  let { app, title = t('passwordRequired'), subtitle = t('passwordRequiredText', { app }), onunlock, ...rest }: Props = $props();
  let form = $state<HTMLFormElement>();
  let password = $state('');
  let error = $state('');
  let checking = $state(false);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (checking) return;
    error = '';
    if (password) {
      checking = true;
      try {
        if (await onunlock(password)) password = '';
        else error = t('wrongPassword');
      } catch (reason) {
        error = reason instanceof Error ? reason.message : String(reason);
      } finally {
        checking = false;
      }
    } else error = t('enterPassword');
    if (!error) return;
    // The field was disabled during the check: focusing it again also reads the error out loud.
    await tick();
    form?.querySelector('input')?.select();
    form?.querySelector('input')?.focus();
  }
</script>

<WelcomeScreen {...rest} {app} {title} {subtitle}>
  <form bind:this={form} novalidate aria-busy={checking || undefined} onsubmit={submit}>
    <PasswordField label={t('password')} name="password" {error} disabled={checking} bind:value={password} oninput={() => (error = '')} />
    <Button type="submit" loading={checking}>{t('unlock')}</Button>
  </form>
</WelcomeScreen>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-16);
  }
</style>
