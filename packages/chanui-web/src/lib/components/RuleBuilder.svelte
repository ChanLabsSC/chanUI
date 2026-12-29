<script lang="ts" module>
  export type RuleParam = { key: string; label: string; help?: string; optional?: boolean };
  /** An app, a service, a device: what sends events, does actions, or both. */
  export type RuleModule = {
    id: string;
    name: string;
    /** `fields`: what the event tells, usable in the condition and, as `{Field}`, in the parameters. */
    events?: { id: string; name: string; fields?: string[] }[];
    actions?: { id: string; name: string; params?: RuleParam[] }[];
  };
  export type Rule = {
    fromModule: string;
    event: string;
    /** Empty: no condition. */
    field?: string;
    value?: string;
    toModule: string;
    action: string;
    params: Record<string, string>;
  };

  /** A first rule to edit; `undefined` while nothing can send an event or do an action. */
  export function newRule(modules: RuleModule[]): Rule | undefined {
    const from = modules.find((m) => m.events?.length);
    const to = modules.find((m) => m.actions?.length);
    return from && to && { fromModule: from.id, event: from.events![0].id, field: '', value: '', toModule: to.id, action: to.actions![0].id, params: {} };
  }
</script>

<script lang="ts" generics="T extends Rule">
  import { Plus, X } from '@lucide/svelte';
  import { t } from '../i18n';
  import Button from './Button.svelte';
  import Select from './Select.svelte';
  import TextField from './TextField.svelte';

  type Props = {
    /** Accessible name, e.g. “New automation”. */
    label: string;
    modules: RuleModule[];
    /** Start with `newRule(modules)`. Put the component in a `<form>`: the needed fields are `required`. */
    rule: T;
  };

  let { label, modules, rule = $bindable() }: Props = $props();
  const options = (list: { id: string; name: string }[] = []) => list.map((o) => ({ value: o.id, label: o.name }));
  const sources = $derived(modules.filter((m) => m.events?.length));
  const targets = $derived(modules.filter((m) => m.actions?.length));
  const events = $derived(modules.find((m) => m.id === rule.fromModule)?.events ?? []);
  const fields = $derived(events.find((e) => e.id === rule.event)?.fields ?? []);
  const actions = $derived(modules.find((m) => m.id === rule.toModule)?.actions ?? []);
  const params = $derived(actions.find((a) => a.id === rule.action)?.params ?? []);

  const set = (change: Partial<Rule>) => (rule = { ...rule, ...change });
  /** The other event does not have the same fields. */
  const setEvent = (change: Partial<Rule>) => set({ field: '', value: '', ...change });

  let box = $state<HTMLElement>();
  /** Last parameter that was being written: gets the inserted fields. */
  let writing = $state('');
  async function insert(field: string) {
    const key = params.some((p) => p.key === writing) ? writing : params[0].key;
    const input = box!.querySelectorAll('input')[params.findIndex((p) => p.key === key)];
    const text = rule.params[key] ?? '';
    const [from, to] = key === writing ? [input.selectionStart ?? text.length, input.selectionEnd ?? text.length] : [text.length, text.length];
    const added = `{${field}}`;
    set({ params: { ...rule.params, [key]: text.slice(0, from) + added + text.slice(to) } });
    await Promise.resolve();
    input.focus();
    input.setSelectionRange(from + added.length, from + added.length);
  }
</script>

<div class="chanui-rule" role="group" aria-label={label}>
  <div class="part">
    <span class="word">{t('ruleWhen')}</span>
    <div class="fields">
      <Select label={t('ruleSource')} options={options(sources)}
        bind:value={() => rule.fromModule, (id) => setEvent({ fromModule: id, event: modules.find((m) => m.id === id)?.events?.[0].id ?? '' })} />
      <Select label={t('ruleEvent')} options={options(events)} bind:value={() => rule.event, (id) => setEvent({ event: id })} />
    </div>
  </div>
  {#if fields.length}
    <div class="part">
      <span class="word">{t('ruleIf')}</span>
      {#if rule.field}
        <div class="fields">
          <Select label={t('ruleField')} options={fields.map((f) => ({ value: f, label: f }))} bind:value={() => rule.field ?? '', (field) => set({ field })} />
          <div class="value">
            <TextField label={t('ruleEquals')} required bind:value={() => rule.value ?? '', (value) => set({ value })} />
            <Button variant="ghost" icon={X} label={t('ruleRemoveCondition')} onclick={() => set({ field: '', value: '' })} />
          </div>
        </div>
      {:else}
        <div class="always">
          <span>{t('ruleAlways')}</span>
          <Button variant="secondary" size="s" icon={Plus} onclick={() => set({ field: fields[0], value: '' })}>{t('ruleAddCondition')}</Button>
        </div>
      {/if}
    </div>
  {/if}
  <div class="part">
    <span class="word">{t('ruleThen')}</span>
    <div class="then">
      <div class="fields">
        <Select label={t('ruleTarget')} options={options(targets)}
          bind:value={() => rule.toModule, (id) => set({ toModule: id, action: modules.find((m) => m.id === id)?.actions?.[0].id ?? '', params: {} })} />
        <Select label={t('ruleAction')} options={options(actions)} bind:value={() => rule.action, (id) => set({ action: id, params: {} })} />
      </div>
      {#if params.length}
        <div bind:this={box} class="fields">
          {#each params as p (`${rule.toModule} ${rule.action} ${p.key}`)}
            <TextField label={p.optional ? t('optionalField', { name: p.label }) : p.label} help={p.help} required={!p.optional} onfocus={() => (writing = p.key)}
              bind:value={() => rule.params[p.key] ?? '', (v) => set({ params: { ...rule.params, [p.key]: v } })} />
          {/each}
        </div>
        {#if fields.length}
          <div class="insert" role="group" aria-label={t('ruleInsert')}>
            <span aria-hidden="true">{t('ruleInsert')}</span>
            {#each fields as f (f)}<Button size="s" variant="secondary" onclick={() => insert(f)}>{f}</Button>{/each}
          </div>
        {/if}
      {/if}
    </div>
  </div>
</div>

<style>
  .chanui-rule {
    container-type: inline-size;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: var(--chanui-color-surface);
  }
  .part {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr);
    gap: var(--chanui-space-12) var(--chanui-space-16);
    padding: 20px;
  }
  .part + .part {
    border-top: 1px solid var(--chanui-color-border);
  }
  .word {
    font: var(--chanui-typography-title3);
  }
  .fields {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
    gap: var(--chanui-space-16);
    align-items: start;
  }
  .value {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--chanui-space-4);
    align-items: end;
  }
  .always, .insert {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--chanui-space-8);
  }
  .always {
    justify-content: space-between;
    min-height: var(--chanui-size-control-s);
  }
  .always span, .insert span {
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-regular);
  }
  .then {
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-16);
  }
  @container (max-width: 520px) {
    .part {
      grid-template-columns: minmax(0, 1fr);
      padding: var(--chanui-space-16);
    }
  }
</style>
