// Text measurement and wrapping. Nothing here ever cuts inside a grapheme.
import { WIDE } from './wide.js';

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
const ZERO = /^[\p{Mark}\p{Default_Ignorable_Code_Point}\u200b\u1160-\u11ff]$/u;
const EMOJI = /\p{Emoji_Presentation}/u;

/** Remove terminal escapes and control characters and normalise newlines. Only code keeps its tabs. */
export function clean(value, tab = '    ') {
  return String(value)
    .toWellFormed()
    .replace(/\r\n?|[\u2028\u2029]/g, '\n')
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '')
    .replace(/\t/g, tab);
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
  if (g === '\t') return 4;
  if (g.includes('\ufe0e')) return 1;
  if (g.includes('\ufe0f') || EMOJI.test(g)) return 2;
  let total = 0;
  for (const ch of g) if (!ZERO.test(ch)) total += isWide(ch.codePointAt(0)) ? 2 : 1;
  return Math.min(total, 2);
}

const PLAIN = /^[ -~]*$/;
export const width = (text) => (PLAIN.test(text) ? text.length : graphemes(text).reduce((n, g) => n + graphemeWidth(g), 0));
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

/** Width of the longest word among those that fit on a line of w columns. */
export const longestFitting = (text, w) =>
  Math.max(0, ...text.split(/\s+/).flatMap(pieces).map((p) => p.width).filter((n) => n <= w));

// A number with its sign, currency and brackets.
const NUMBER = /[([]?(?:(?<![\p{L}\d])[-+−])?[$€£]?(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?%?[)\]]?(?!\p{M})/gu;
export const longestNumber = (text) => maxWidth(text.match(NUMBER) ?? []);
/** Graphemes, with each number as one piece. */
function atoms(word) {
  const out = [];
  let at = 0;
  for (const m of word.matchAll(NUMBER)) {
    out.push(...graphemes(word.slice(at, m.index)), m[0]);
    at = m.index + m[0].length;
  }
  return [...out, ...graphemes(word.slice(at))];
}

// Cut an overlong word, after punctuation such as / or - when that fills most of the line.
// A number is never cut, even when it is wider than the line: part of an ID is a wrong ID.
function splitLong(word, w) {
  const out = [];
  let cur = [];
  let used = 0;
  for (const g of atoms(word)) {
    const gw = width(g);
    // A long piece can need a second cut, when it does not fit after what the first one carried over.
    while (used + gw > w && cur.length) {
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

/** Lines of code as written. Breaking one would change what the reader copies. */
export const codeLines = (code) => code.replace(/\n+$/, '').split('\n');
