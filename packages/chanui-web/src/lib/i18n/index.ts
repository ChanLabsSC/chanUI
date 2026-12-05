import { en } from './en';

export type Messages = Record<keyof typeof en, string>;
export type MessageKey = keyof Messages;
export { en };
export { fr } from './fr';

let current: Messages = en;

/** Replaces the language of the whole interface, e.g. `setMessages(fr)`. */
export function setMessages(messages: Messages) {
  current = messages;
}

/** Translated text; `{name}` is replaced by `params.name`. */
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  return current[key].replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`));
}
