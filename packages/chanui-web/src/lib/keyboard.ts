/**
 * Navigation au clavier d'un groupe à focus itinérant (onglets, segments, menus).
 * Flèches, Début et Fin déplacent la sélection ; `select` reçoit le nouvel index,
 * puis le focus suit l'élément qui porte tabindex="0".
 */
export function rovingKeydown(
  e: KeyboardEvent,
  count: number,
  current: number,
  select: (index: number) => void,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
) {
  const prev = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
  const next = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
  let i: number;
  if (e.key === prev) i = (current - 1 + count) % count;
  else if (e.key === next) i = (current + 1) % count;
  else if (e.key === 'Home') i = 0;
  else if (e.key === 'End') i = count - 1;
  else return;
  e.preventDefault();
  select(i);
  const group = e.currentTarget as HTMLElement;
  queueMicrotask(() => (group.querySelector('[tabindex="0"]') as HTMLElement | null)?.focus());
}
