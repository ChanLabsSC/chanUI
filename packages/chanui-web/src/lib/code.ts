// Light syntax colouring, without a parser: comments, strings, numbers, keywords. Same logic as `chanui::code` in Rust.

export type CodeKind = 'plain' | 'comment' | 'string' | 'number' | 'keyword';
export type CodeSpan = { kind: CodeKind; text: string };

const KEYWORDS = new Set(
  ('as async await break case catch class const continue def default do done elif else enum export extends false fi finally fn for from ' +
  'func function if impl import in interface let loop match mod mut new nil none not null or and package pass pub raise return ' +
  'self static struct super switch then this throw true try type undefined use var where while with yield').split(' '),
);
const STRING = String.raw`"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|` + '`(?:\\\\[\\s\\S]|[^`\\\\])*`';
const WORD = String.raw`([A-Za-z_]\w*)|(\d[\w.]*)`;
const SLASH = new RegExp(String.raw`(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(${STRING})|${WORD}`, 'g');
const HASH = new RegExp(String.raw`((?<!\S)#[^\n]*)|(${STRING})|${WORD}`, 'g');

/** Lines of coloured spans. `hash`: comments start with `#` (shell, YAML, Python, TOML) instead of `//`. */
export function highlight(source: string, hash = false): CodeSpan[][] {
  const lines: CodeSpan[][] = [[]];
  const push = (kind: CodeKind, text: string) => text.split('\n').forEach((part, i) => {
    if (i) lines.push([]);
    if (!part) return;
    const line = lines[lines.length - 1];
    const last = line[line.length - 1];
    if (last?.kind === kind) last.text += part;
    else line.push({ kind, text: part });
  });
  let at = 0;
  for (const m of source.matchAll(hash ? HASH : SLASH)) {
    push('plain', source.slice(at, m.index));
    push(m[1] ? 'comment' : m[2] ? 'string' : m[4] ? 'number' : KEYWORDS.has(m[3]) ? 'keyword' : 'plain', m[0]);
    at = m.index + m[0].length;
  }
  push('plain', source.slice(at));
  return lines;
}
