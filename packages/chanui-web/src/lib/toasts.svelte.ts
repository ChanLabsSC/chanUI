import { t } from './i18n';

export type Tone = 'neutral' | 'success' | 'info' | 'warning' | 'error' | 'accent';

export type ToastInput = {
  title: string;
  description?: string;
  tone?: Tone;
  action?: { label: string; onclick: () => void };
  /** 0 à 100 : affiche une barre de progression. */
  progress?: number;
  /** Fermeture automatique en ms ; 0 pour la désactiver. Par défaut : token motion.toastStack.autoDismiss. */
  duration?: number;
  /** Called once when the toast leaves, whatever the reason. */
  onclose?: () => void;
};

export type Toast = ToastInput & { id: number };

/** A past toast, for `NotificationCenter`. */
export type Notification = Pick<ToastInput, 'title' | 'description' | 'tone'> & { id: number; time: Date; read: boolean };

let next = 1;
export const toasts = $state<Toast[]>([]);
/** The last 50 toasts, newest first. */
export const notifications = $state<Notification[]>([]);

export function toast(input: ToastInput): number {
  const id = next++;
  toasts.unshift({ tone: 'neutral', ...input, id });
  notifications.unshift({ id, title: input.title, description: input.description, tone: input.tone ?? 'neutral', time: new Date(), read: false });
  if (notifications.length > 50) notifications.pop();
  return id;
}

export function updateToast(id: number, patch: Partial<ToastInput>) {
  const item = toasts.find((x) => x.id === id);
  if (item) Object.assign(item, patch);
  const past = notifications.find((x) => x.id === id);
  if (!past) return;
  if (patch.title !== undefined) past.title = patch.title;
  if ('description' in patch) past.description = patch.description;
  if (patch.tone) past.tone = patch.tone;
}

export function dismiss(id: number) {
  const i = toasts.findIndex((x) => x.id === id);
  if (i >= 0) toasts.splice(i, 1)[0].onclose?.();
}

type UndoInput = Omit<ToastInput, 'title' | 'action' | 'onclose'> & { undo: () => void; commit?: () => void };

/**
 * Deletion that can be undone: hide the item first, then call this. `commit` runs when the toast leaves without
 * “Undo”. If the page closes before that, `commit` never runs: nothing is lost.
 */
export function toastUndo(title: string, { undo, commit, ...input }: UndoInput): number {
  let undone = false;
  return toast({
    ...input,
    title,
    action: { label: t('undo'), onclick: () => { undone = true; undo(); } },
    onclose: () => { if (!undone) commit?.(); },
  });
}
