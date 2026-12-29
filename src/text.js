// Text measurement and wrapping. Nothing here ever cuts inside a grapheme.
import { WIDE } from './wide.js';

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
const ZERO = /^[\p{Mark}\p{Default_Ignorable_Code_Point}\u200b\u1160-\u11ff]$/u;
const EMOJI = /\p{Emoji_Presentation}/u;

/** Remove terminal escapes and control characters, normalise newlines and tabs. */
export function clean(value) {
  return String(value)
    .toWellFormed()
    .replace(/\r\n?|[\u2028\u2029]/g, '\n')
    .replace(/\t/g, '    ')
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, '');
}

export const graphemes = (text) => Array.from(segmenter.segment(text), (s) => s.segment);

function isWide(cp) {
  if (cp < WIDE[0][0]) return false;
  let lo = 0;
  let hi = WIDE.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cp < WIDE[mid][0]) hi = mid - 1;
    else if (cp > WIDE[mid][1]) lo = mid + 1;
    else return true;
  }
  return false;
}

/** Columns taken by one grapheme: 0, 1 or 2. */
export function graphemeWidth(g) {
  if (g.length === 1 && g >= ' ' && g <= '~') return 1;
  if (g.includes('\ufe0e')) return 1;
  if (g.includes('\ufe0f') || EMOJI.test(g)) return 2;
  let total = 0;
  for (const ch of g) if (!ZERO.test(ch)) total += isWide(ch.codePointAt(0)) ? 2 : 1;
  return Math.min(total, 2);
}

export const width = (text) => graphemes(text).reduce((n, g) => n + graphemeWidth(g), 0);
export const maxWidth = (texts) => texts.reduce((n, t) => Math.max(n, width(t)), 0);
export const padEnd = (text, w) => text + ' '.repeat(Math.max(0, w - width(text)));
export const padStart = (text, w) => ' '.repeat(Math.max(0, w - width(text))) + text;

const NO_START = /^[、。，．！？）」』】〉》：；・ー…,.!?;:)\]}%]/u;
const NO_END = /[（「『【〈《([{]$/u;

// Split a word where a line may break without a space: beside wide characters.
function pieces(word) {
  const out = [];
  let prevWide = false;
  for (const g of graphemes(word)) {
    const w = graphemeWidth(g);
    const last = out.at(-1);
    if (last && (!(w === 2 || prevWide) || NO_START.test(g) || NO_END.test(last.text))) {
      last.text += g;
      last.width += w;
    } else out.push({ text: g, width: w });
    prevWide = w === 2;
  }
  return out;
}

// Cut an overlong word, after punctuation such as / or - when that fills most of the line.
function splitLong(word, w) {
  const out = [];
  let cur = [];
  let used = 0;
  for (const g of graphemes(word)) {
    const gw = graphemeWidth(g);
    if (used + gw > w && cur.length) {
      let cut = cur.length;
      for (let i = cur.length; i > cur.length / 2; i--) {
        if (/[/\-_.?&=:,]/.test(cur[i - 1])) { cut = i; break; }
      }
      out.push(cur.slice(0, cut).join(''));
      cur = cur.slice(cut);
      used = width(cur.join(''));
    }
    cur.push(g);
    used += gw;
  }
  if (cur.length) out.push(cur.join(''));
  return out;
}

/** Wrap prose to w columns. Keeps explicit newlines, adds no hyphens or ellipses. */
export function wrap(text, w) {
  const lines = [];
  for (const paragraph of String(text).split('\n')) {
    let line = '';
    let used = 0;
    const put = (space, piece, pw) => {
      if (line && used + space.length + pw <= w) {
        line += space + piece;
        used += space.length + pw;
        return;
      }
      if (line) lines.push(line);
      const parts = pw > w ? splitLong(piece, w) : [piece];
      lines.push(...parts.slice(0, -1));
      line = parts.at(-1);
      used = width(line);
    };
    for (const [, space, word] of paragraph.matchAll(/( *)([^ ]+)/g)) {
      pieces(word).forEach((p, i) => put(i ? '' : space, p.text, p.width));
    }
    lines.push(line);
  }
  return lines;
}

/**
 * Wrap one line of code without losing a space. Continuations indent further than nested code.
 * A single space at a break stays at the end of its line. A longer run moves to the next line,
 * where it can be seen. exact keeps all leading spaces, otherwise a deep indent is reduced.
 */
export function wrapCode(line, w, exact = false) {
  if (width(line) <= w) return [line];
  const indent = Math.min(line.match(/^ */)[0].length, exact ? Infinity : Math.floor(w / 2) - 2);
  const next = ' '.repeat(Math.min(indent + (w >= 20 ? 4 : 2), Math.floor(w / 2)));
  const out = [];
  let prefix = exact ? '' : ' '.repeat(indent);
  let rest = graphemes(exact ? line : line.trimStart());
  while (rest.length) {
    const room = w - prefix.length;
    let used = 0;
    let n = 0;
    while (n < rest.length && used + graphemeWidth(rest[n]) <= room) used += graphemeWidth(rest[n++]);
    if (n < rest.length) {
      // Break at a space when the word it would cut fits on the next line.
      let start = n;
      while (start && rest[start - 1] !== ' ') start--;
      let end = n;
      while (end < rest.length && rest[end] !== ' ') end++;
      let run = start;
      while (run && rest[run - 1] === ' ') run--;
      if (start - run > 1) start = run;
      if (run && width(rest.slice(start, end).join('')) <= w - next.length) n = start;
    }
    out.push(prefix + rest.slice(0, n).join(''));
    rest = rest.slice(n);
    prefix = next;
  }
  return out;
}

/** Shrink every indent level to 2 or 1 columns when code is too wide, keeping the nesting. */
export function compactIndent(lines, w) {
  if (lines.every((l) => width(l) <= w)) return lines;
  const levels = [...new Set(lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length))].sort((a, b) => a - b);
  const step = (levels.length - 1) * 2 <= w / 3 ? 2 : 1;
  return lines.map((l) => {
    const by = l.match(/^ */)[0].length;
    return ' '.repeat(Math.min(by, Math.max(0, levels.indexOf(by)) * step)) + l.slice(by);
  });
}

export const wrapCodeBlock = (code, w, exact) =>
  code.replace(/\n+$/, '').split('\n').flatMap((l) => wrapCode(l, w, exact));
