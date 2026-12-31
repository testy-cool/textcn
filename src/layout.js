// Layout helpers shared by the components. Each returns lines no wider than w.
import { compare, fail, floor, fmt, isNumber, least, most, percentOf, signed, subtract } from './number.js';
import { maxWidth, padEnd, padStart, width, wrap } from './text.js';

export { InputError, add, compare, fail, fmt, isNumber, least, most, percentOf, signed, subtract, sum } from './number.js';

export const BAR_MAX = 40;
export const MIN_WIDTH = 12;

/** Drop binary floating point noise from a number that only sets the size of a mark. */
export const calc = (n) => Number(n.toPrecision(12));
/** a - b with its sign. */
export const difference = (a, b) => signed(subtract(a, b));
export const show = (v) => (isNumber(v) ? fmt(v) : v);
/** part / whole for a percentage. Rounding never makes a part look like the whole. */
export const ratio = (part, whole) => (part / whole === 1 && compare(part, whole) ? 1 - 1e-9 : part / whole);

const SCALED = /^\s?(?:[kmbt%]|bn|mil|mln|thousand|million|billion)(?![a-z])/i;
/** The author's label for a value, followed by the exact value unless the label already states it. */
export function shown(display, value) {
  const negative = compare(value, 0) < 0;
  const size = negative ? subtract(0, value) : value;
  const exact = [...display.matchAll(/\d[\d,]*(?:\.\d+)?/g)].some((m) => {
    const before = display.slice(0, m.index);
    const after = display.slice(m.index + m[0].length);
    if (/\d[., ]$/.test(before) || /^[., ]\d/.test(after) || SCALED.test(after)) return false; // part of a longer number, or 12k
    return /[-−(][$€£]?$/.test(before) === negative && compare(m[0].replaceAll(',', ''), size) === 0;
  });
  return exact ? display : `${display} (${fmt(value)})`;
}

/** Percentage to one decimal. Only a true whole reads 100%, only a true zero reads 0%. */
export function pct(fraction) {
  const v = calc(fraction * 100);
  if (v > 0 && v < 0.05) return '<0.1%';
  if (v < 100 && v >= 99.95) return '99.9%';
  return `${fmt(calc(Math.round(v * 10) / 10))}%`;
}

export const indent = (lines, by = 2) => lines.map((l) => ' '.repeat(by) + l);

/** draw(w) indented, or at the full width when a number, which is never cut, would stick out. */
function nest(draw, w, by = 2) {
  const lines = draw(w - by);
  return maxWidth(lines) > w - by ? draw(w) : indent(lines, by);
}

/** Put blank lines between groups of lines. */
export const spaced = (groups) =>
  groups.filter((g) => g.length).flatMap((g, i) => (i ? ['', ...g] : g));

/** A title with a line behind it, up to column w. */
export function heading(name, w, c) {
  const left = w - width(name) - 1;
  return left >= 3 && c.g.rule ? [`${name} ${c.g.rule.repeat(left)}`] : wrap(name, w);
}

/** Prefix, then text that hangs under its own first column. */
export function hang(prefix, text, w) {
  const pw = width(prefix);
  if (pw > w / 2) return [...wrap(prefix.trimEnd(), w), ...indent(wrap(text, w - 2))];
  return wrap(text, w - pw).map((l, i) => (i ? ' '.repeat(pw) : prefix) + l);
}

const longestWord = (text) => maxWidth(text.split(/\s+/));

/** Label and value rows. Aligned when they fit, otherwise the value goes under its label. */
export function pairs(rows, w, { right = false } = {}) {
  const kw = maxWidth(rows.map(([k]) => k));
  const room = w - kw - 2;
  const oneLine = !rows.some(([k]) => k.includes('\n'));
  if (oneLine && kw <= w / 2 && rows.every(([, v]) => longestWord(v) <= room)) {
    const vw = Math.min(room, maxWidth(rows.map(([, v]) => v)));
    return rows.flatMap(([k, v]) =>
      wrap(v, room).map((l, i) => padEnd(i ? '' : k, kw + 2) + (right ? padStart(l, vw) : l)));
  }
  return rows.flatMap(([k, v]) => [...wrap(k, w), ...(v ? nest((n) => wrap(v, n), w) : [])]);
}

/** Label on the left, value on the right edge. */
export function ends(label, value, w) {
  const lines = wrap(label, w);
  const gap = w - width(lines.at(-1)) - width(value);
  if (gap >= 2) lines[lines.length - 1] += ' '.repeat(gap) + value;
  else lines.push(...nest((n) => wrap(value, n), w));
  return lines;
}

/** Join short facts on as few lines as possible without breaking one apart. */
export function facts(items, w, gap = '  ') {
  const lines = [];
  for (const item of items) {
    const last = lines.at(-1);
    if (last !== undefined && width(last) + gap.length + width(item) <= w) {
      lines[lines.length - 1] += gap + item;
    } else lines.push(...hang('', item, w));
  }
  return lines;
}

const NUMERIC = /^[-+~<>≈]?\s*[$€£]?\s*[-+]?\d[\d,.\s]*\s*(%|[a-z]{1,3})?$/i;

/**
 * Table that turns into labelled records when its columns do not fit.
 * sections: [{ title?, rows }]
 */
export function table({ headers, sections, align, footer }, c) {
  // Without charts, each value stands next to its own header instead of under it.
  const flat = (v) => String(v).replace(/\n/g, ' ');
  const head = headers.map(flat);
  const groups = sections.map((s) => ({ title: s.title, rows: s.rows.map((r) => r.map(flat)) }));
  const foot = footer?.map(flat);
  const all = groups.flatMap((g) => g.rows).concat(foot ? [foot] : []);
  const cols = head.map((h, i) => Math.max(width(h), maxWidth(all.map((r) => r[i]))));
  const total = cols.reduce((a, b) => a + b, 0) + 2 * (cols.length - 1);
  if (c.look.charts && total <= c.w && maxWidth(groups.map((g) => g.title ?? '')) <= c.w) {
    const right = head.map((_, i) => (align?.[i] ? align[i] === 'right'
      : i > 0 && all.every((r) => !r[i] || NUMERIC.test(r[i]))));
    const line = (r) => r.map((v, i) => (right[i] ? padStart : padEnd)(v, cols[i])).join('  ');
    const rule = c.g.rule.repeat(total);
    const body = spaced(groups.map((g) => [...(g.title ? [g.title] : []), ...g.rows.map(line)]));
    const top = head.some(Boolean) ? [line(head), rule] : [];
    return [...top, ...body, ...(foot ? [rule, line(foot)] : [])];
  }
  const values = (r, w) => pairs(r.slice(1).map((v, i) => [head[i + 1], v]), w);
  // One record that needs the full width takes the indentation from all, so that they look alike.
  const by = all.every((r) => maxWidth(values(r, c.w - 2)) <= c.w - 2) ? 2 : 0;
  const record = (r) => [
    ...wrap(head[0] ? `${head[0]}: ${r[0]}` : r[0], c.w),
    ...indent(values(r, c.w - by), by),
  ];
  const out = groups.map((g) => [
    ...(g.title ? [...wrap(g.title, c.w), c.g.rule.repeat(Math.min(c.w, width(g.title)))] : []),
    ...spaced(g.rows.map(record)),
  ]);
  if (foot) out.push([c.g.rule.repeat(c.w), ...record(foot)]);
  return spaced(out);
}

/** Refuse rows that would silently shift or drop a value. */
export function sameLength(rows, count, path) {
  rows.forEach((r, i) => {
    if (r.length !== count) fail(`${path(i)} has ${r.length} value(s), expected ${count}`);
  });
}

/** Glyphs in a bar. Emoji often draw a little wider than two columns, so their bars stop two short. */
export function cellsIn(w, glyph) {
  const gw = width(glyph);
  return Math.max(1, Math.floor((Math.min(w, BAR_MAX) - (gw === 2 ? 2 : 0)) / gw));
}

/** Filled cells for a fraction. Non-zero shows at least one, less than whole never looks full. */
export function filled(fraction, cells) {
  let n = Math.round(Math.min(1, Math.max(0, fraction)) * cells);
  if (fraction > 0) n = Math.max(1, n);
  if (fraction < 1 && cells > 1) n = Math.min(cells - 1, n);
  return n;
}

export function bar(fraction, w, g, track = true) {
  const cells = cellsIn(w, g.fill);
  const n = filled(fraction, cells);
  return g.fill.repeat(n) + (track ? g.track.repeat(cells - n) : '');
}

/** One row per item. draw(w) returns the bar. They share a line when the bar gets min columns. */
export function barRows(items, c, min = 10 * width(c.g.fill)) {
  if (!c.look.bars) return pairs(items.map((i) => [i.label, i.value]), c.w, { right: c.look.charts });
  const kw = maxWidth(items.map((i) => i.label));
  const vw = maxWidth(items.map((i) => i.value));
  const room = c.w - kw - vw - 4;
  if (room >= min && !items.some((i) => i.label.includes('\n'))) {
    const bw = Math.min(room, BAR_MAX);
    return items.map((i) => `${padEnd(i.label, kw)}  ${padEnd(i.draw(bw), bw)}  ${padStart(i.value, vw)}`);
  }
  const bw = Math.min(c.w, BAR_MAX);
  return items.flatMap((i) => [...ends(i.label, i.value, bw), ...(i.draw(bw) ? [i.draw(bw)] : [])]);
}

/** Vertical columns. Returns h lines, using eighth blocks when the glyph set has them. */
export function columns(values, { lo, hi, h, cw = 1, gap = 0, floor = false }, g) {
  const steps = g.columns.length - 1;
  const levels = values.map((v) => {
    const f = hi === lo ? 0 : (v - lo) / (hi - lo);
    const n = Math.round(f * h * steps);
    return floor || v > lo ? Math.max(1, n) : n;
  });
  return Array.from({ length: h }, (_, row) => {
    const base = (h - 1 - row) * steps;
    return levels
      .map((n) => g.columns[Math.min(steps, Math.max(0, n - base))].repeat(cw))
      .join(' '.repeat(gap));
  });
}

export const chunk = (arr, n) =>
  Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

/** Sparkline rows on one scale, wrapping instead of dropping points. */
export function spark(data, c) {
  if (!c.look.charts) return wrap(`${c.words.order}: ${data.map(fmt).join(', ')}`, c.w);
  const lo = Math.min(0, ...data);
  const hi = Math.max(0, ...data);
  return chunk(data, Math.min(c.w, 60)).flatMap((part) =>
    columns(part, { lo, hi, h: c.g.columns.length > 2 ? 1 : 4, floor: true }, c.g));
}

export const range = (data, c) =>
  `${c.words.low} ${fmt(least(data))}, ${c.words.high} ${fmt(most(data))}, ${c.words.last} ${fmt(data.at(-1))}`;

const DOTS = [[0x01, 0x08], [0x02, 0x10], [0x04, 0x20], [0x40, 0x80]];

/** Line or area chart on a dot grid: Braille gives 2 by 4 dots per character, ASCII one. */
export function plotGrid(data, { cols, rows, lo, hi, area }, g) {
  const sx = g.braille ? 2 : 1;
  const sy = g.braille ? 4 : 1;
  const [dw, dh] = [cols * sx, rows * sy];
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
  const dot = (x, y) => {
    const [cx, cy] = [Math.floor(x / sx), Math.floor(y / sy)];
    grid[cy][cx] |= g.braille ? DOTS[y % 4][x % 2] : 1;
  };
  const yOf = (v) => (hi === lo ? Math.floor((dh - 1) / 2) : Math.round(((hi - v) / (hi - lo)) * (dh - 1)));
  const xOf = (i) => (data.length === 1 ? 0 : Math.round((i * (dw - 1)) / (data.length - 1)));
  const base = yOf(Math.max(lo, Math.min(hi, 0)));
  const column = (x, y) => {
    dot(x, y);
    if (area) for (let k = Math.min(y, base); k <= Math.max(y, base); k++) dot(x, k);
  };
  data.forEach((v, i) => {
    let [x, y] = [xOf(i), yOf(v)];
    column(x, y);
    if (!i) return;
    const [tx, ty] = [xOf(i - 1), yOf(data[i - 1])];
    const [dx, dy] = [Math.abs(tx - x), Math.abs(ty - y)];
    let err = dx - dy;
    while (x !== tx || y !== ty) {
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += Math.sign(tx - x); }
      if (e2 < dx) { err += dx; y += Math.sign(ty - y); }
      column(x, y);
    }
  });
  return {
    lines: grid.map((r) => r.map((b) => (g.braille ? String.fromCharCode(0x2800 + b) : b ? '*' : ' ')).join('')),
    rowOf: (v) => Math.floor(yOf(v) / sy),
  };
}

// Highest value in each heat level. The marks and their key both read it, so they cannot disagree.
const heatTop = (k, max) => (k === 4 ? max : percentOf(max, k * 25));
export const heatLevel = (v, max) => (v <= 0 ? 0 : [1, 2, 3].find((k) => compare(v, heatTop(k, max)) <= 0) ?? 4);
/** Key for the heat levels in use. */
export function heatKey(values, g) {
  const max = most(values);
  const key = [`${g.heat[0]} 0`];
  if (max <= 0) return key;
  const whole = values.every((v) => compare(v, floor(v)) === 0);
  for (let k = 1; k <= 4; k++) {
    const top = whole ? floor(heatTop(k, max)) : heatTop(k, max);
    const under = whole ? floor(heatTop(k - 1, max)) : 0;
    if (whole && compare(under, top) === 0) continue;
    const low = whole ? subtract(under, -1) : 0;
    const label = !whole ? `up to ${fmt(top)}` : compare(low, top) ? `${fmt(low)}-${fmt(top)}` : fmt(top);
    key.push(`${g.heat[k]} ${label}`);
  }
  return key;
}

/** Side by side blocks. Only used where the caller checked there is room. */
export function beside(blocks, w, gap = 3) {
  const cw = Math.floor((w - gap * (blocks.length - 1)) / blocks.length);
  const cols = blocks.map((b) => b(cw));
  const h = Math.max(...cols.map((l) => l.length));
  return Array.from({ length: h }, (_, i) =>
    cols.map((l) => padEnd(l[i] ?? '', cw)).join(' '.repeat(gap)).trimEnd());
}

export const accent = (item, c) => item.label + (item.accent ? ` ${c.g.mark}` : '');
