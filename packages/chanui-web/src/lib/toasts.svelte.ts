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
};

export type Toast = ToastInput & { id: number };

let next = 1;
export const toasts = $state<Toast[]>([]);

export function toast(input: ToastInput): number {
  const id = next++;
  toasts.unshift({ tone: 'neutral', ...input, id });
  return id;
}

export function updateToast(id: number, patch: Partial<ToastInput>) {
  const item = toasts.find((t) => t.id === id);
  if (item) Object.assign(item, patch);
}

export function dismiss(id: number) {
  const i = toasts.findIndex((t) => t.id === id);
  if (i >= 0) toasts.splice(i, 1);
}
