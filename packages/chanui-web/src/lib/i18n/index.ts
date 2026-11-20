import { fr } from './fr';

export type Messages = typeof fr;
export type MessageKey = keyof Messages;

let current: Messages = fr;

/** Remplace la langue de toute l'interface. */
export function setMessages(messages: Messages) {
  current = messages;
}

/** Texte traduit ; `{nom}` est remplacé par `params.nom`. */
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  return current[key].replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`));
}
