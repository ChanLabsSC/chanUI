/** Lower case without accents, for searches typed by hand. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** The text without its last character; an emoji counts as one. */
export function withoutLast(text: string): string {
  return [...text].slice(0, -1).join('');
}

/** Heading of a title in an alphabetical list: “A” to “Z”, or “#” for the rest. */
export function letterOf(text: string): string {
  const first = normalize(text.trim()).charAt(0).toUpperCase();
  return first >= 'A' && first <= 'Z' ? first : '#';
}
