// Copie les polices (TTF) et les icônes Lucide utilisées par le kit natif, et génère ui/icons.slint.
// Lancer après avoir ajouté une icône à ICONS : node scripts/sync-assets.mjs
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ui = root + 'crates/chanui/ui/';
const nm = root + 'node_modules/';

export const ICONS = [
  'bell', 'check', 'chevron-down', 'chevron-left', 'chevron-right', 'chevrons-left', 'circle-alert', 'circle-check',
  'circle-x', 'copy', 'ellipsis', 'file-text', 'folder-git-2', 'image', 'info', 'layers', 'link', 'mail',
  'message-square', 'music', 'pencil', 'plus', 'rocket', 'scroll-text', 'search', 'settings', 'sparkles', 'trash-2',
  'triangle-alert', 'users', 'x', 'play', 'pause', 'volume-2', 'volume-x', 'upload', 'file', 'trending-up', 'trending-down', 'folder', 'folder-open', 'calendar', 'clock', 'grip-vertical', 'compass', 'server-crash', 'lock', 'shield-off', 'house', 'layout-grid', 'user', 'refresh-cw',
  'skip-back', 'skip-forward', 'list-ordered', 'list-music', 'list-start', 'heart', 'shuffle', 'disc-3', 'user-round', 'circle-minus', 'arrow-left', 'download', 'mic-vocal', 'moon', 'picture-in-picture-2', 'maximize-2',
  'repeat', 'repeat-1', 'zoom-in', 'zoom-out', 'image-off', 'circle-question-mark',
  'eye', 'eye-off', 'minus', 'star', 'chevrons-up-down', 'arrow-up', 'arrow-down', 'list', 'captions', 'maximize', 'minimize', 'wifi-off', 'palette', 'clapperboard', 'delete', 'arrow-big-up',
  'paperclip', 'send-horizontal', 'hourglass', 'ban',
];

const FONTS = [
  ['@expo-google-fonts/nunito/400Regular/Nunito_400Regular.ttf', 'Nunito-Regular.ttf'],
  ['@expo-google-fonts/nunito/600SemiBold/Nunito_600SemiBold.ttf', 'Nunito-SemiBold.ttf'],
  ['@expo-google-fonts/nunito/700Bold/Nunito_700Bold.ttf', 'Nunito-Bold.ttf'],
  ['@expo-google-fonts/jetbrains-mono/400Regular/JetBrainsMono_400Regular.ttf', 'JetBrainsMono-Regular.ttf'],
];

mkdirSync(ui + 'fonts', { recursive: true });
mkdirSync(ui + 'icons', { recursive: true });
for (const [from, to] of FONTS) copyFileSync(nm + from, ui + 'fonts/' + to);
// Les icônes sont teintées par Slint (colorize) : le trait doit être opaque.
for (const name of ICONS) {
  const svg = readFileSync(`${nm}lucide-static/icons/${name}.svg`, 'utf8').replace(/<!--[\s\S]*?-->\s*/g, '');
  writeFileSync(`${ui}icons/${name}.svg`, svg);
}

const lines = [
  '// Généré par scripts/sync-assets.mjs. Ne pas modifier à la main.',
  '// Icônes Lucide (licence ISC), trait de 2 px, bouts arrondis.',
  'export global ChanIcons {',
  ...ICONS.map((n) => `    out property <image> ${n}: @image-url("icons/${n}.svg");`),
  '}',
  '',
];
writeFileSync(ui + 'icons.slint', lines.join('\n'));
console.log(`${FONTS.length} polices et ${ICONS.length} icônes copiées.`);
