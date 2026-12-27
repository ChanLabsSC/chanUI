export type ConfirmInput = {
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Destructive action: red button and warning icon. */
  danger?: boolean;
  /** Text the user must type before confirming (e.g. the name of what gets deleted). */
  requiredText?: string;
};

type Pending = ConfirmInput & { resolve: (ok: boolean) => void };
export const pending = $state<{ current: Pending | null }>({ current: null });

/** Asks for a confirmation in the page's `<ConfirmDialog />`. Resolves to `false` when cancelled or closed. */
export function confirm(input: ConfirmInput): Promise<boolean> {
  // A new question replaces the one still open, which counts as cancelled.
  pending.current?.resolve(false);
  return new Promise((resolve) => {
    pending.current = { ...input, resolve };
  });
}

export function answer(ok: boolean) {
  pending.current?.resolve(ok);
  pending.current = null;
}
