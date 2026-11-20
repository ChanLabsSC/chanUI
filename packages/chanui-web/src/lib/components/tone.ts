import { CircleAlert, CircleCheck, Info, Sparkles, TriangleAlert, Bell } from '@lucide/svelte';
import type { Tone } from '../toasts.svelte';

/** Icône par ton : l'état n'est jamais porté par la couleur seule. */
export const toneIcon = {
  neutral: Bell,
  success: CircleCheck,
  info: Info,
  warning: TriangleAlert,
  error: CircleAlert,
  accent: Sparkles,
} satisfies Record<Tone, unknown>;
