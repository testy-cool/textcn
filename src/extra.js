// Components of textcn itself. MDXCN has no counterpart for these.
import { bool, list, num, obj, oneOf, pos, str, text } from './schema.js';
import { clean, maxWidth, padEnd, padStart, width, wrap } from './text.js';
import { BAR_MAX, MIN_WIDTH, bar, barRows, calc, chunk, compare, fail, facts, fmt, hang, heading, least, most, pairs, pct, ratio, show, spaced, subtract, signed, sum } from './layout.js';
import { qr as encode } from './qr.js';
import { structure } from './structure.js';
import { parseTime } from './time.js';

const title = { title: str };
const height = { height: { type: 'number', minimum: 3, maximum: 20 } };
const flat = (v) => String(v).replace(/\s*\n\s*/g, ' ');
const centre = (s, w) => { const left = Math.floor((w - width(s)) / 2); return ' '.repeat(left) + s + ' '.repeat(w - width(s) - left); };

const LINES = {
  h: '─', v: '│', cross: '┼',
  // By the sides that have a line: 1 up, 2 right, 4 down, 8 left.
  box: [' ', '│', '─', '└', '│', '│', '┌', '├', '─', '┘', '─', '┴', '┐', '┤', '┬', '┼'],
  right: '►', left: '◄', dotted: '╌', start: '├', end: '┤',
  passed: '●', here: '◉', ahead: '○', done: '━', todo: '╌', doneV: '┃', todoV: '╎',
  up: '█', down: '▒', wick: '│', half: '▒', middle: '┃', node: '●', fork: '╯', merge: '╮', begin: '╭',
};
const PLAIN = {
  h: '-', v: '|', cross: '+',
  box: [' ', '|', '-', '+', '|', '|', '+', '+', '-', '+', '-', '+', '+', '+', '+', '+'],
  right: '>', left: '<', dotted: '.', start: '|', end: '|',
  passed: '*', here: '@', ahead: 'o', done: '=', todo: '-', doneV: '|', todoV: '|',
  up: '#', down: 'o', wick: '|', half: '=', middle: '|', node: '*', fork: '/', merge: '\\', begin: '/',
};
const rich = (c) => c.g.columns.length > 2;
const marks = (c) => (rich(c) ? LINES : PLAIN);

/** A sheet of characters. Text is placed by column, so wide characters count as two. */
function sheet(w, h) {
  const cells = Array.from({ length: h }, () => new Array(w).fill(' '));
  const put = (x, y, s) => {
    let at = x;
    for (const { segment } of new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)) {
      const n = width(segment);
      cells[y][at] = segment;
      for (let i = 1; i < n; i++) cells[y][at + i] = '';
      at += n;
    }
  };
  const free = (x, y, n) => x >= 0 && y >= 0 && y < h && x + n <= w && cells[y].slice(x, x + n).every((s) => s === ' ');
  return { cells, put, free, lines: () => cells.map((r) => r.join('')) };
}

const DIGITS = {
  0: '█▀█|█ █|▀▀▀', 1: '▀█ | █ |▀▀▀', 2: '▀▀█|█▀▀|▀▀▀', 3: '▀▀█| ▀█|▀▀▀', 4: '█ █|▀▀█|  ▀', 5: '█▀▀|▀▀█|▀▀▀',
  6: '█▀▀|█▀█|▀▀▀', 7: '▀▀█|  █|  ▀', 8: '█▀█|█▀█|▀▀▀', 9: '█▀█|▀▀█|▀▀▀',
  '.': ' | |▀', ',': ' | |▌', ':': ' |▀|▀', '-': '   |▀▀▀|   ', '+': '   |▄█▄| ▀ ',
};
const big = {
  schema: obj({ value: text }, { ...title, label: str, hint: str }),
  render: ({ value, label, hint }, c) => {
    const s = flat(show(value));
    const [, before, digits, after] = /^([^\d]*?)([-+]?\d[\d.,:]*)\s*(.*)$/.exec(s) ?? [];
    const words = facts([label, hint].filter(Boolean), c.w);
    if (digits && rich(c) && c.look.charts) {
      const shapes = [...digits].map((d) => DIGITS[d].split('|'));
      const rows = [0, 1, 2].map((r) => shapes.map((d) => d[r]).join(' '));
      const lead = before ? `${before.trim()} ` : '';
      const out = rows.map((r, i) => (i ? ' '.repeat(width(lead)) : lead) + r + (i === 2 && after ? ` ${after}` : ''));
      if (maxWidth(out) <= c.w) return [...out, ...(words.length ? ['', ...words] : [])];
    }
    return [...wrap(s, c.w), ...words];
  },
};

const columns = {
  schema: obj({ items: list(obj({ label: str, value: pos })) }, { ...title, ...height }),
  render: ({ items, height: h = 6 }, c) => {
    const labels = items.map((i) => flat(i.label));
    const values = items.map((i) => fmt(i.value));
    const cw = Math.max(3, maxWidth([...labels, ...values]));
    const gap = [3, 2, 1].find((n) => items.length * (cw + n) - n <= c.w);
    const top = most(items.map((i) => i.value));
    if (!gap || !c.look.bars) {
      return barRows(items.map((i, n) => ({
        label: labels[n], value: values[n],
        draw: (w) => c.g.fill.repeat(compare(i.value, 0) ? Math.max(1, Math.round((i.value / top) * Math.floor(w / width(c.g.fill)))) : 0),
      })), c);
    }
    const glyphs = rich(c) ? [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'] : [' ', '#'];
    const steps = glyphs.length - 1;
    const levels = items.map((i) => (compare(i.value, 0) ? Math.max(1, Math.round((i.value / top) * h * steps)) : 0));
    const tops = levels.map((n) => Math.ceil(n / steps));
    const bw = Math.min(cw, 6);
    const rows = Array.from({ length: Math.max(...tops) + 1 }, (_, k) => k).reverse().map((row) => items.map((_, i) => {
      if (row === tops[i]) return centre(values[i], cw);
      return centre(glyphs[Math.min(steps, Math.max(0, levels[i] - row * steps))].repeat(bw), cw);
    }).join(' '.repeat(gap)));
    return [...rows, marks(c).h.repeat(items.length * (cw + gap) - gap), labels.map((l) => centre(l, cw)).join(' '.repeat(gap))];
  },
};

const corner = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
const quadrant = {
  schema: obj({ items: list(obj({ label: str, x: pos, y: pos })) }, {
    ...title, max: { ...pos, description: 'End of both scales. Default 10' },
    left: { ...str, description: 'What a low x means' }, right: str, top: { ...str, description: 'What a high y means' }, bottom: str,
    corners: obj({}, Object.fromEntries(corner.map((k) => [k, str]))),
  }),
  render: ({ items, max = 10, left, right, top, bottom, corners = {} }, c) => {
    if (compare(max, 0) === 0) fail('quadrant.max must be above 0');
    items.forEach((i, n) => ['x', 'y'].forEach((k) => {
      if (compare(i[k], max) > 0) fail(`quadrant.items[${n}].${k} is above the max of ${fmt(max)}`);
    }));
    const where = (i) => corner[(i.y / max >= 0.5 ? 0 : 2) + (i.x / max >= 0.5 ? 1 : 0)];
    const names = Object.fromEntries(corner.map((k) => [k, corners[k] === undefined ? '' : flat(corners[k])]));
    const w = Math.min(c.w, 61) - (Math.min(c.w, 61) % 2 ? 0 : 1);
    const half = (w - 1) / 2;
    const ids = width(String(items.length));
    if (!c.look.charts || c.w < 24 || Object.values(names).some((n) => width(n) > half - ids - 2)) {
      const axes = [[left, right, 'x'], [bottom, top, 'y']].filter(([a, b]) => a || b)
        .flatMap(([a, b, k]) => wrap(`${k}: 0 ${a ?? ''} to ${fmt(max)} ${b ?? ''}`.replace(/ +/g, ' ').trim(), c.w));
      const place = { topLeft: 'low x, high y', topRight: 'high x, high y', bottomLeft: 'low x, low y', bottomRight: 'high x, low y' };
      return spaced([axes, ...corner.map((k) => {
        const inside = items.filter((i) => where(i) === k);
        if (!inside.length && !names[k]) return [];
        return [...wrap(names[k] || place[k], c.w), ...(inside.length ? inside.flatMap((i) => hang('  ', `${i.label} (x ${fmt(i.x)}, y ${fmt(i.y)})`, c.w)) : ['  none'])];
      })]);
    }
    const g = marks(c);
    const rows = 5;
    const s = sheet(w, rows * 2 + 1);
    for (let y = 0; y <= rows * 2; y++) s.put(half, y, g.v);
    for (let x = 0; x < w; x++) s.put(x, rows, x === half ? g.cross : g.h);
    corner.forEach((k, n) => s.put(n % 2 ? w - width(names[k]) : 0, n < 2 ? 0 : rows * 2, names[k]));
    // The ends of the x axis are named on the axis itself when that leaves some of it to see.
    const [low, high] = [left, right].map((t) => (t ? flat(t) : ''));
    const inline = [low, high].every((t) => width(t) <= half - 4);
    if (inline && low) s.put(0, rows, `${low} `);
    if (inline && high) s.put(w - width(high) - 1, rows, ` ${high}`);
    const spot = (v, size) => { // 0 to size-1 before the middle, then size+1 to 2*size
      const f = (v / max) * 2;
      return f < 1 ? Math.min(size - 1, Math.floor(f * size)) : size + 1 + Math.min(size - 1, Math.floor((f - 1) * size));
    };
    items.forEach((i, n) => {
      const id = String(n + 1);
      const [x0, y0] = [spot(i.x, half), rows * 2 - spot(i.y, rows)];
      const spots = [];
      for (let y = 1; y < rows * 2; y++) for (let x = 0; x < w; x++) {
        // The first and last line belong to the names of the quarters. Stay on the right side of both lines, however crowded it gets.
        if ((x < half) === (x0 < half) && (y < rows) === (y0 < rows) && (x + id.length <= half || x > half)) spots.push([x, y]);
      }
      const near = ([x, y]) => Math.abs(x - x0) + 2 * Math.abs(y - y0);
      const at = spots.sort((a, b) => near(a) - near(b)).find(([x, y]) => s.free(x, y, id.length) && [x - 1, x + id.length].every((k) => [undefined, ' ', g.v, g.h].includes(s.cells[y][k])));
      if (!at) fail('quadrant.items has too many items for one quarter');
      s.put(at[0], at[1], id);
    });
    const middle = (t) => (t ? wrap(t, w).map((l) => centre(l, w)) : []);
    const across = inline ? [] : left && right && width(flat(left)) + width(flat(right)) + 2 <= w ? [flat(left) + ' '.repeat(w - width(flat(left)) - width(flat(right))) + flat(right)]
      : [left && `Left: ${left}`, right && `Right: ${right}`].filter(Boolean).flatMap((t) => wrap(t, c.w));
    return [...middle(top), ...s.lines(), ...middle(bottom), ...across, '',
      ...items.flatMap((i, n) => hang(`${padStart(String(n + 1), ids)}  `, i.label, c.w))];
  },
};

/** Cut a rectangle between grid lines into one part per item. null when a part would be too small for a mark. */
function divide(items, [x0, y0, x1, y1]) {
  if (items.length === 1) return x1 - x0 >= 4 && y1 - y0 >= 2 ? [{ item: items[0], box: [x0, y0, x1, y1] }] : null;
  const total = items.reduce((n, i) => n + Number(i.value), 0);
  let [run, cut] = [0, 0];
  while (cut < items.length - 1 && (!cut || run + items[cut].value / 2 < total / 2)) run += Number(items[cut++].value);
  const share = run / total;
  const wide = x1 - x0 >= (y1 - y0) * 2;
  const [from, to, min] = wide ? [x0, x1, 4] : [y0, y1, 2];
  if (to - from < min * 2) return null;
  const at = Math.min(to - min, Math.max(from + min, Math.round(from + (to - from) * share)));
  const a = divide(items.slice(0, cut), wide ? [x0, y0, at, y1] : [x0, y0, x1, at]);
  const b = a && divide(items.slice(cut), wide ? [at, y0, x1, y1] : [x0, at, x1, y1]);
  return b && [...a, ...b];
}
const treemap = {
  schema: obj({ items: list(obj({ label: str, value: pos })) }, { ...title, unit: str, ...height }),
  render: ({ items, unit, height: h }, c) => {
    const total = sum(items.map((i) => i.value));
    if (compare(total, 0) === 0) fail('treemap.items needs a value above 0');
    const amount = (i) => `${fmt(i.value)}${unit ? ` ${unit}` : ''}`;
    const share = (i) => pct(ratio(i.value, total));
    const sorted = items.toSorted((a, b) => compare(b.value, a.value));
    const shown = sorted.filter((i) => compare(i.value, 0) > 0);
    const w = Math.min(c.w, 72);
    const tall = Math.round(h ?? Math.min(16, Math.max(8, w * 0.24)));
    const parts = c.look.bars && divide(shown, [0, 0, w - 1, tall]);
    if (!parts) return pairs(sorted.map((i) => [flat(i.label), `${amount(i)}  ${share(i)}`]), c.w);
    const edges = Array.from({ length: tall + 1 }, () => new Array(w).fill(0));
    for (const { box: [x0, y0, x1, y1] } of parts) {
      for (let x = x0; x < x1; x++) for (const y of [y0, y1]) { edges[y][x] |= 2; edges[y][x + 1] |= 8; }
      for (let y = y0; y < y1; y++) for (const x of [x0, x1]) { edges[y][x] |= 4; edges[y + 1][x] |= 1; }
    }
    const s = sheet(w, tall + 1);
    edges.forEach((r, y) => r.forEach((e, x) => { if (e) s.put(x, y, marks(c).box[e]); }));
    const listed = sorted.filter((i) => !shown.includes(i));
    for (const { item, box: [x0, y0, x1, y1] } of parts) {
      const [room, rows] = [x1 - x0 - 1, y1 - y0 - 1];
      const label = flat(item.label);
      const ways = [[label, `${amount(item)}  ${share(item)}`], [label, amount(item)], [`${label}  ${amount(item)}`]];
      // A space on both sides of the text when it fits, else none.
      const [say, by] = [2, 1].flatMap((n) => ways.map((t) => [t, n])).find(([t, n]) => t.length <= rows && maxWidth(t) + (n - 1) * 2 <= room) ?? [];
      if (say) say.forEach((t, i) => s.put(x0 + by, y0 + 1 + i, t));
      else { listed.push(item); s.put(x0 + (room > 3 ? 2 : 1), y0 + 1, String(listed.length)); }
    }
    const ids = width(String(listed.length));
    return [...s.lines(), ...(listed.length ? ['', ...listed.flatMap((i, n) => hang(`${padStart(String(n + 1), ids)}  `, `${flat(i.label)}  ${amount(i)}  ${share(i)}`, c.w))] : [])];
  },
};

const sequence = {
  schema: obj({ steps: list(obj({ from: str, to: str, label: str }, { reply: { ...bool, description: 'Draw a dotted line' } })) },
    { ...title, actors: { ...list(str), description: 'Order from left to right. Default: as they appear' } }),
  render: ({ steps, actors }, c) => {
    const names = actors ?? [...new Set(steps.flatMap((s) => [s.from, s.to]))];
    steps.forEach((s, n) => ['from', 'to'].forEach((k) => { if (!names.includes(s[k])) fail(`sequence.steps[${n}].${k} is not one of the actors: ${names.join(', ')}`); }));
    const at = names.map(() => 0);
    const say = names.map(flat);
    const labels = steps.map((s) => flat(s.label));
    const spans = steps.map((s) => [names.indexOf(s.from), names.indexOf(s.to)].sort((a, b) => a - b));
    at[0] = Math.floor(width(say[0]) / 2);
    let edge = at[0] + Math.ceil(width(say[0]) / 2);
    for (let i = 1; i < names.length; i++) {
      at[i] = at[i - 1] + Math.ceil((width(say[i - 1]) + width(say[i])) / 2) + 2;
      spans.forEach(([a, b], n) => {
        if (b === i && a < b) at[i] = Math.max(at[i], at[a] + width(labels[n]) + 4);
        if (a === b && a === i - 1) at[i] = Math.max(at[i], at[a] + width(labels[n]) + 6);
      });
    }
    spans.forEach(([a, b], n) => { if (a === b) edge = Math.max(edge, at[a] + width(labels[n]) + 5); });
    edge = Math.max(edge, at.at(-1) + Math.ceil(width(say.at(-1)) / 2) + 1);
    if (!c.look.charts || edge > c.w) {
      return steps.flatMap((s, n) => hang(`${padStart(String(n + 1), width(String(steps.length)))}. `, `${flat(s.from)} ${c.g.arrow} ${flat(s.to)}\n${labels[n]}`, c.w));
    }
    const g = marks(c);
    const line = (draw) => { const s = sheet(c.w, 1); at.forEach((x) => s.put(x, 0, g.v)); draw?.(s.put); return s.lines()[0]; };
    const head = sheet(c.w, 1);
    say.forEach((n, i) => head.put(at[i] - Math.floor(width(n) / 2), 0, n));
    const roomy = c.w >= 40 && !c.look.dense;
    return [...head.lines(), ...steps.flatMap((s, n) => {
      const [a, b] = spans[n];
      const [x, y] = [at[a], at[b]];
      const rule = s.reply ? g.dotted : g.h;
      const before = roomy || !n ? [line()] : [];
      if (a === b) return [...before, line((put) => put(x, 0, `${g.start}${rule}${rule} ${labels[n]}`))];
      const right = s.from === names[a];
      return [...before, line((put) => put(x + 2, 0, labels[n])), line((put) => {
        put(x, 0, `${right ? g.start : g.v}${right ? '' : g.left}${rule.repeat(y - x - 2)}${right ? g.right : ''}${right ? g.v : g.end}`);
        at.slice(a + 1, b).forEach((m) => put(m, 0, g.cross));
      })];
    }), line()];
  },
};

const candles = {
  schema: obj({ candles: list(obj({ open: num, high: num, low: num, close: num })) }, { ...title, labels: list(text), ...height }),
  render: ({ candles: all, labels, height: h = 9 }, c) => {
    all.forEach((k, n) => {
      if (compare(k.high, most([k.open, k.close, k.low])) < 0) fail(`candles.candles[${n}].high is below another price`);
      if (compare(k.low, least([k.open, k.close])) > 0) fail(`candles.candles[${n}].low is above another price`);
    });
    if (labels && ![2, all.length].includes(labels.length)) fail(`candles.labels has ${labels.length} value(s), expected ${all.length}, or 2 for the first and last`);
    const [hi, lo] = [most(all.map((k) => k.high)), least(all.map((k) => k.low))];
    const [first, last] = [all[0].open, all.at(-1).close];
    const change = subtract(last, first);
    const span = labels ? wrap(labels.length === 1 ? String(labels[0]) : `${labels[0]} to ${labels.at(-1)}`, c.w) : [];
    const summary = facts([`Open ${fmt(first)}`, `high ${fmt(hi)}`, `low ${fmt(lo)}`, `last ${fmt(last)}`,
      `${signed(change)}${first > 0 ? ` (${change > 0 ? '+' : ''}${fmt(calc(Math.round((change / first) * 1000) / 10))}%)` : ''}`], c.w);
    const aw = maxWidth([fmt(hi), fmt(lo)]);
    const room = c.w - aw - 3;
    if (!c.look.charts || room < 5) {
      return spaced([all.flatMap((k, n) => hang('', `${labels?.length === all.length ? labels[n] : n + 1}: open ${fmt(k.open)}, high ${fmt(k.high)}, low ${fmt(k.low)}, close ${fmt(k.close)}`, c.w)),
        labels?.length === all.length ? [] : span, summary]);
    }
    const g = marks(c);
    const gap = all.length * 2 - 1 <= room ? 1 : 0;
    const row = (v) => (hi === lo ? 0 : Math.round(((hi - v) / (hi - lo)) * (h - 1)));
    const parts = chunk(all, gap ? room : Math.max(1, room)).map((part) => Array.from({ length: h }, (_, y) => {
      const mark = y === 0 ? fmt(hi) : y === Math.round(h) - 1 ? fmt(lo) : '';
      return `${padStart(mark, aw)} ${mark ? g.end : g.v} ${part.map((k) => {
        const [a, b] = [row(Math.max(k.open, k.close)), row(Math.min(k.open, k.close))];
        if (y >= a && y <= b) return k.close >= k.open ? g.up : g.down;
        return y >= row(k.high) && y <= row(k.low) ? g.wick : ' ';
      }).join(' '.repeat(gap))}`;
    }));
    return [...spaced(parts), ...(span.length ? span : []), '', ...facts([`${g.up} up`, `${g.down} down`], c.w), ...summary];
  },
};

const quantile = (sorted, q) => {
  const at = (sorted.length - 1) * q;
  const [a, b] = [sorted[Math.floor(at)], sorted[Math.ceil(at)]];
  return at % 1 && compare(a, b) ? calc(Number(a) + (b - a) * (at % 1)) : a;
};
const spread = {
  schema: obj({ items: list(obj({ label: str, values: list(num) })) }, { ...title, unit: str }),
  render: ({ items, unit }, c) => {
    const five = items.map((i) => { const v = i.values.toSorted(compare); return [0, 0.25, 0.5, 0.75, 1].map((q) => quantile(v, q)); });
    const [lo, hi] = [least(five.map((f) => f[0])), most(five.map((f) => f[4]))];
    const g = marks(c);
    const u = unit ? ` ${unit}` : '';
    const labels = items.map((i) => flat(i.label));
    const range = five.map((f) => `${fmt(f[0])} to ${fmt(f[4])}`);
    const [kw, mw, rw] = [labels, five.map((f) => `${fmt(f[2])}${u}`), range].map(maxWidth);
    // The range stands beside the median when that leaves enough room for the drawing.
    const full = c.look.bars && c.w - kw - mw - rw - 8 >= 20;
    const vw = full ? mw + rw + 4 : mw;
    const rows = barRows(items.map((i, n) => ({
      label: labels[n], value: `${padStart(`${fmt(five[n][2])}${u}`, mw)}${full ? `  ${padEnd(`(${range[n]})`, rw + 2)}` : ''}`,
      draw: (w) => {
        const at = five[n].map((v) => (hi === lo ? 0 : Math.round(((v - lo) / (hi - lo)) * (w - 1))));
        // Rounding must not hide that some values are below or above the middle half.
        if (compare(five[n][0], five[n][1]) && at[4] > at[0]) at[1] = Math.max(at[1], at[0] + 1);
        if (compare(five[n][3], five[n][4]) && at[4] > at[1]) at[3] = Math.min(at[3], at[4] - 1);
        at[3] = Math.max(at[3], at[1]);
        at[2] = Math.min(at[3], Math.max(at[1], at[2]));
        return Array.from({ length: w }, (_, x) => (x < at[0] || x > at[4] ? ' ' : x === at[2] ? g.middle
          : x >= at[1] && x <= at[3] ? g.half : x === at[0] ? g.start : x === at[4] ? g.end : g.h)).join('').trimEnd();
      },
    })), c);
    const ranges = full ? [] : pairs(items.map((_, n) => [labels[n], `${range[n]}${u}`]), c.w);
    // The scale stands under the drawing: at its left edge, or after the labels when they share the line.
    const room = c.w - kw - vw - 4;
    const [from, size] = room >= 10 ? [kw + 2, Math.min(room, BAR_MAX)] : [0, Math.min(c.w, BAR_MAX)];
    const scale = c.look.bars && compare(lo, hi) && width(fmt(lo)) + width(fmt(hi)) + 2 <= size
      ? [' '.repeat(from) + fmt(lo) + ' '.repeat(size - width(fmt(lo)) - width(fmt(hi))) + fmt(hi)] : [];
    return spaced([[...(c.look.bars ? [] : wrap('Median', c.w)), ...rows, ...scale], [...(c.look.bars ? [] : wrap('Lowest to highest', c.w)), ...ranges],
      c.look.bars ? facts([`${g.middle} median`, `${g.half} middle half`, `${g.start}${g.h}${g.end} all`], c.w) : []]);
  },
};

const ridge = {
  schema: obj({ items: list(obj({ label: str, values: list(num) })) }, { ...title, unit: str }),
  render: ({ items, unit }, c) => {
    const every = items.flatMap((i) => i.values);
    const [lo, hi] = [least(every), most(every)];
    const u = unit ? ` ${unit}` : '';
    const labels = items.map((i) => flat(i.label));
    const middle = items.map((i) => `${fmt(quantile(i.values.toSorted(compare), 0.5))}${u}`);
    const [kw, mw] = [maxWidth(labels), maxWidth(middle)];
    const ends = [fmt(lo), `${fmt(hi)}${u}`];
    const room = c.w - kw - mw - 4;
    const cells = Math.min(48, room >= 12 ? room : c.w);
    if (!rich(c) || !c.look.bars || cells < 12 || compare(lo, hi) === 0 || width(ends.join('')) + 1 > cells) {
      return pairs(items.map((i, n) => [labels[n], `median ${middle[n]}, ${fmt(least(i.values))} to ${fmt(most(i.values))}${u}`]), c.w);
    }
    const rows = items.map(({ values }) => {
      const count = new Array(cells).fill(0);
      values.forEach((v) => { count[Math.min(cells - 1, Math.floor(((v - lo) / (hi - lo)) * cells))]++; });
      // Smoothed over the neighbours, so that a few dozen values still give a shape.
      const soft = count.map((n, x) => (count[x - 1] ?? 0) + 2 * n + (count[x + 1] ?? 0));
      const top = Math.max(...soft);
      return soft.map((n) => (n ? '▂▃▄▅▆▇█'[Math.ceil((n / top) * 7) - 1] : '▁')).join('');
    });
    const from = room >= 12 ? kw + 2 : 0;
    return [...rows.flatMap((r, n) => (from ? [`${padEnd(labels[n], kw)}  ${r}  ${padStart(middle[n], mw)}`]
      : [...(width(labels[n]) + mw + 2 <= c.w ? [labels[n] + ' '.repeat(cells - width(labels[n]) - width(middle[n])) + middle[n]] : [...wrap(labels[n], c.w), ...wrap(middle[n], c.w)]), r])),
    `${' '.repeat(from)}${ends[0]}${' '.repeat(cells - width(ends.join('')))}${ends[1]}`, '', ...wrap('Taller means more often. The number is the median.', c.w)];
  },
};

const branches = {
  schema: obj({ commits: { ...list(obj({ label: str }, {
    branch: { ...str, description: 'Default: the branch of the oldest commit' }, id: text, merge: { ...str, description: 'Branch that this commit merges in' },
  })), description: 'Newest first, like git log' } }, title),
  render: ({ commits }, c) => {
    const main = commits.at(-1).branch ?? commits.find((k) => k.branch)?.branch ?? 'main';
    const all = commits.map((k) => ({ ...k, branch: k.branch ?? main }));
    const names = [main];
    all.forEach((k) => [k.branch, k.merge].forEach((b) => { if (b !== undefined && !names.includes(b)) names.push(b); }));
    const oldest = (b) => all.findLastIndex((k) => k.branch === b);
    const parent = { };
    all.forEach((k, n) => {
      if (k.merge === undefined) return;
      if (k.merge === k.branch || oldest(k.merge) <= n) fail(`branches.commits[${n}].merge is "${k.merge}", which has no older commit`);
      parent[k.merge] ??= k.branch;
    });
    const lead = names.length * 2 + 1;
    const seen = new Set();
    const words = (k) => {
      const newest = !seen.has(k.branch);
      seen.add(k.branch);
      return `${k.id === undefined ? '' : `${k.id} `}${k.label}${newest ? ` (${k.branch})` : ''}`;
    };
    if (!c.look.charts || lead > c.w / 2) {
      return all.flatMap((k) => hang(`${c.g.item} `, `${words(k)}${k.merge === undefined ? '' : `, merges ${k.merge}`}`, c.w));
    }
    const g = marks(c);
    const live = names.map(() => false);
    const lanes = (own = {}, from = 0, to = 0) => padEnd(names.map((_, i) => {
      const joined = i >= from && i < to ? g.h : ' ';
      return (own[i] ?? (from < i && i < to ? (live[i] ? g.cross : g.h) : live[i] ? g.v : ' ')) + joined;
    }).join('').trimEnd(), lead);
    return all.flatMap((k, n) => {
      const lane = names.indexOf(k.branch);
      const other = k.merge === undefined ? -1 : names.indexOf(k.merge);
      const [a, b] = other < 0 ? [0, 0] : [Math.min(lane, other), Math.max(lane, other)];
      const first = lanes({ [lane]: g.node, ...(other < 0 ? {} : { [other]: live[other] ? (other > lane ? g.end : g.start) : other > lane ? g.merge : g.begin }) }, a, b);
      live[lane] = true;
      if (other >= 0) live[other] = true;
      const label = wrap(words(k), c.w - lead);
      const out = label.map((l, i) => (i ? lanes() : first) + l);
      if (lane && oldest(k.branch) === n) {
        const base = names.indexOf(parent[k.branch] ?? main);
        const [p, q] = [Math.min(lane, base), Math.max(lane, base)];
        live[lane] = false;
        out.push(lanes({ [lane]: lane > base ? g.fork : '╰', [base]: live[base] ? (lane > base ? g.start : g.end) : (lane > base ? g.begin : g.merge) }, p, q).trimEnd());
        live[base] = true;
      }
      return out;
    });
  },
};

const track = {
  schema: obj({ stops: list(obj({ label: str }, { state: oneOf('done', 'now', 'next'), note: str })) }, title),
  render: ({ stops }, c) => {
    const state = (s) => s.state ?? 'next';
    if (!c.look.charts) return stops.flatMap((s) => hang(`${c.g[state(s)]} `, s.label + (s.note ? `\n${s.note}` : ''), c.w));
    const g = marks(c);
    const dot = { done: g.passed, now: g.here, next: g.ahead };
    const [labels, notes] = [stops.map((s) => flat(s.label)), stops.map((s) => flat(s.note ?? ''))];
    const cw = maxWidth([...labels, ...notes]) + 2;
    if (stops.length > 1 && cw * stops.length - 2 <= c.w) {
      const w = Math.min(Math.floor((c.w + 2) / stops.length), cw + 6);
      const mid = Math.floor((w - 2) / 2);
      const line = stops.map((s, i) => {
        const link = i === stops.length - 1 ? '' : (state(stops[i + 1]) === 'next' ? g.todo : g.done).repeat(w - 1);
        return dot[state(s)] + link;
      }).join('');
      // The first name starts under the first dot, the others are centred under theirs.
      const under = (names) => { const s = sheet(c.w + w, 1); names.forEach((t, i) => s.put(mid + i * w - Math.floor((width(t) - 1) / 2), 0, t)); return s.lines()[0].trimEnd(); };
      return [' '.repeat(mid) + line, under(labels), ...(notes.some(Boolean) ? [under(notes)] : [])];
    }
    return stops.flatMap((s, i) => {
      const next = stops[i + 1];
      const link = !next ? ' ' : state(next) === 'next' ? g.todoV : g.doneV;
      const words = [...wrap(s.label, c.w - 3), ...(s.note ? wrap(s.note, c.w - 3) : [])];
      return [...words.map((l, n) => `${n ? link : dot[state(s)]}  ${l}`), ...(next && !c.look.dense ? [link] : [])];
    });
  },
};

const qr = {
  schema: obj({ text: { ...str, description: 'Usually a link' } }, { ...title, caption: str, on: { ...oneOf('dark', 'light'), description: 'Background of the reader. Default dark' } }),
  render: ({ text: body, caption, on = 'dark' }, c) => {
    const under = [...wrap(body, c.w), ...(caption ? wrap(caption, c.w) : [])];
    const code = rich(c) && c.look.charts ? encode(body) : null;
    const border = code && [4, 2].find((b) => code.length + b * 2 <= c.w);
    if (!border) return [...under, ...(code ? wrap(`A QR code needs ${code.length + 4} columns`, c.w) : [])];
    const size = code.length + border * 2;
    const lit = (x, y) => (y >= size ? on === 'light' ? false : null : !code[y - border]?.[x - border]) === (on === 'dark');
    const rows = Array.from({ length: Math.ceil(size / 2) }, (_, r) => Array.from({ length: size }, (_, x) =>
      ' ▀▄█'[(lit(x, r * 2) ? 1 : 0) + (r * 2 + 1 < size && lit(x, r * 2 + 1) ? 2 : 0)]).join(''));
    return [...rows, '', ...under];
  },
};

const panels = {
  raw: ['rows'], // cleaned when each child is drawn
  schema: obj({ rows: { ...list(list(obj({}, {
    title: str, component: str, props: { type: 'object' }, list: { ...list(str), description: 'Lines with a bullet, instead of component and props' },
    span: { type: 'number', minimum: 1, maximum: 12, description: 'Share of the row. Default 1' },
    strong: { ...bool, description: 'Double border, for the one panel that matters most' }, footer: { ...str, description: 'Last line, such as a question' },
  }))), description: 'Each row is a list of panels that stand side by side when the message has 60 columns or more' } }, title),
  render: ({ rows }, c) => {
    const all = rows.map((row, y) => row.map((p, x) => {
      if ((p.list === undefined) === (p.component === undefined)) fail(`panels.rows[${y}][${x}] needs either component and props, or list`);
      if (p.component !== undefined && !p.props) fail(`panels.rows[${y}][${x}] needs props`);
      const { title: own, ...rest } = p.props ?? {};
      const name = p.title ?? own;
      return {
        name: name === undefined ? '' : flat(clean(name)), span: p.span ?? 1, strong: p.strong,
        draw: (w) => [...(p.list ? p.list.flatMap((l) => hang(`${c.g.item} `, clean(l), w)) : c.child({ component: p.component, props: p.title === undefined ? rest : p.props }, w)), ...(p.footer ? ['', ...hang(c.look.charts ? `${c.g.now} ` : '', clean(p.footer), w)] : [])],
      };
    }));
    const thin = rich(c) ? ['╭', '╮', '╰', '╯', '─', '│'] : ['+', '+', '+', '+', '-', '|'];
    const thick = rich(c) ? ['╔', '╗', '╚', '╝', '═', '║'] : ['#', '#', '#', '#', '=', '#'];
    const edge = (p) => (p.strong ? thick : thin);
    /** The panels of one row in boxes, or null when one of them needs more room. */
    const beside = (row) => {
      const room = c.w - (row.length - 1);
      const total = row.reduce((n, p) => n + p.span, 0);
      const widths = row.map((p) => Math.floor((room * p.span) / total));
      widths[widths.length - 1] += room - widths.reduce((a, b) => a + b, 0);
      if (widths.some((w) => w - 4 < MIN_WIDTH)) return null;
      const before = c.kept.blocks;
      const bodies = row.map((p, i) => {
        const lines = p.draw(widths[i] - 4);
        return width(p.name) > widths[i] - 6 ? [...wrap(p.name, widths[i] - 4), '', ...lines] : lines;
      });
      // A border would be copied along with code, and a long number would break it.
      if (c.kept.blocks > before || bodies.some((b, i) => maxWidth(b) > widths[i] - 4)) return null;
      const tall = Math.max(...bodies.map((b) => b.length));
      const line = (draw) => row.map((p, i) => draw(p, widths[i], i)).join(' ');
      return [
        line((p, w) => { const [tl, tr, , , h] = edge(p); const t = p.name && width(p.name) <= w - 6 ? ` ${p.name} ` : ''; return `${tl}${t && h}${t}${h.repeat(w - 2 - width(t) - (t ? 1 : 0))}${tr}`; }),
        ...Array.from({ length: tall }, (_, y) => line((p, w, i) => { const v = edge(p)[5]; return `${v} ${padEnd(bodies[i][y] ?? '', w - 4)} ${v}`; })),
        line((p, w) => { const [, , bl, br, h] = edge(p); return `${bl}${h.repeat(w - 2)}${br}`; }),
      ];
    };
    const out = [];
    let boxed = false;
    for (const row of all) {
      const box = c.look.charts && c.w >= 60 ? beside(row) : null;
      const part = box ?? spaced(row.map((p) => [...(p.name ? heading(p.name, c.w, p.strong && c.g.rule ? { g: { rule: rich(c) ? '═' : '=' } } : c) : []), ...p.draw(c.w)]));
      out.push(...(out.length && !(box && boxed) ? [''] : []), ...part);
      boxed = Boolean(box);
    }
    return out;
  },
};

const span = { type: 'object', properties: { label: str, value: pos, children: list({ $ref: '#/$defs/span' }, 0) }, required: ['label', 'value'], additionalProperties: false };
const flame = {
  schema: { ...obj({ label: str, value: pos, children: list({ $ref: '#/$defs/span' }) }, { ...title, unit: str }), $defs: { span } },
  render: ({ unit, title: _, ...root }, c) => {
    if (compare(root.value, 0) === 0) fail('flame.value must be above 0');
    const amount = (n) => `${fmt(n.value)}${unit ? ` ${unit}` : ''}`;
    const share = (n) => pct(ratio(n.value, root.value));
    const visit = (n, path) => {
      const inside = sum((n.children ?? []).map((k) => k.value));
      if (compare(inside, n.value) > 0) fail(`${path}.children add up to ${fmt(inside)}, more than their parent's ${fmt(n.value)}`);
      n.children?.forEach((k, i) => visit(k, `${path}.children[${i}]`));
    };
    visit(root, 'flame');
    const w = Math.min(c.w, 100);
    if (!c.look.bars || w < 56) {
      const nodes = (n) => ({ label: n.label, meta: n === root ? amount(n) : `${amount(n)}  ${share(n)}`, children: (n.children ?? []).map(nodes) });
      return structure.tree.render({ nodes: [nodes(root)] }, c);
    }
    const boxes = [];
    const small = [];
    const lay = (n, x0, x1, depth) => {
      if (x1 - x0 < 4) { small.push(n); return; }
      boxes.push({ n, x0, x1, depth });
      let run = 0;
      for (const k of n.children ?? []) {
        const at = (v) => x0 + Math.round((v / n.value) * (x1 - x0));
        lay(k, at(run), at(run + Number(k.value)), depth + 1);
        run += Number(k.value);
      }
    };
    lay(root, 0, w - 1, 0);
    const rows = (Math.max(...boxes.map((b) => b.depth)) + 1) * 2 + 1;
    const edges = Array.from({ length: rows }, () => new Array(w).fill(0));
    for (const { x0, x1, depth } of boxes) {
      for (let x = x0; x < x1; x++) for (const y of [depth * 2, depth * 2 + 2]) { edges[y][x] |= 2; edges[y][x + 1] |= 8; }
      for (let y = depth * 2; y < depth * 2 + 2; y++) for (const x of [x0, x1]) { edges[y][x] |= 4; edges[y + 1][x] |= 1; }
    }
    const s = sheet(w, rows);
    edges.forEach((r, y) => r.forEach((e, x) => { if (e) s.put(x, y, marks(c).box[e]); }));
    const listed = [];
    for (const { n, x0, x1, depth } of boxes) {
      const room = x1 - x0 - 1;
      const label = flat(n.label);
      const fits = [`${label}  ${amount(n)}${n === root ? '' : `  ${share(n)}`}`, `${label}  ${amount(n)}`].find((t) => width(t) + 2 <= room);
      // A name without its amount still goes in the box. The amount is then listed below.
      const name = !fits && width(label) <= room ? label : null;
      if (name) small.push(n);
      else if (!fits) listed.push(n);
      const said = fits ?? name ?? String(listed.length);
      s.put(x0 + (width(said) + 2 <= room ? 2 : 1), depth * 2 + 1, said);
    }
    const drawn = new Set(boxes.map((b) => b.n));
    const ids = listed.length ? width(String(listed.length)) + 2 : 0;
    const words = (n) => `${flat(n.label)}  ${amount(n)}  ${share(n)}`;
    return [...s.lines(), ...(listed.length || small.length ? [''] : []),
      ...listed.flatMap((n, i) => hang(padEnd(String(i + 1), ids), words(n), c.w)), ...small.flatMap((n) => hang(' '.repeat(ids), words(n) + (drawn.has(n) ? '' : ', too small to draw'), c.w))];
  },
};

const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const long = (m) => [Math.floor(m / 60) && `${Math.floor(m / 60)} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ');
const day = {
  schema: obj({ events: list(obj({ label: str, start: { ...str, description: 'Such as 09:30' }, end: str }, { note: str })) }, title),
  render: ({ events }, c) => {
    const all = events.map((e, i) => {
      const [start, end] = ['start', 'end'].map((k) => parseTime(e[k], `day.events[${i}].${k}`));
      if (end <= start) fail(`day.events[${i}].end must be after its start`);
      return { ...e, from: start, to: end };
    }).sort((a, b) => a.from - b.from || a.to - b.to);
    const boxed = c.look.charts && c.w >= 24;
    const w = Math.min(c.w, 44) - 6;
    const [tl, tr, bl, br, h, v] = c.g.box;
    const out = [];
    let free = 0;
    let end = all[0].from;
    for (const e of all) {
      if (e.from > end) { free += e.from - end; out.push(...wrap(`${long(e.from - end)} free`, c.w - 6).map((l) => (boxed ? `      ${l}` : l))); }
      const words = [e.label, e.note].filter(Boolean);
      const clash = e.from < end ? [`(overlaps by ${long(Math.min(end, e.to) - e.from)})`] : [];
      if (!boxed) out.push(...hang('', `${clock(e.from)} to ${clock(e.to)}`, c.w), ...[...words, ...clash].flatMap((t) => wrap(t, c.w - 2)).map((l) => `  ${l}`));
      else {
        const body = [...words, ...clash].flatMap((t) => wrap(t, w - 4));
        // One line per hour, so that a long event looks long.
        const lines = Math.max(body.length, Math.min(8, Math.round((e.to - e.from) / 60)));
        out.push(`${clock(e.from)} ${tl}${h.repeat(w - 2)}${tr}`, ...Array.from({ length: lines }, (_x, i) => `      ${v} ${padEnd(body[i] ?? '', w - 4)} ${v}`), `${clock(e.to)} ${bl}${h.repeat(w - 2)}${br}`);
      }
      end = Math.max(end, e.to);
    }
    return [...out, ...(free ? ['', ...wrap(`${long(free)} free between ${clock(all[0].from)} and ${clock(end)}`, c.w)] : [])];
  },
};

const overlap = {
  schema: obj({ sets: { ...list(str), description: 'Two to eight names' }, rows: list(obj({ in: { ...list(str, 0), description: 'The sets this group belongs to' }, value: pos }, { label: str })) }, title),
  render: ({ sets, rows }, c) => {
    if (sets.length < 2 || sets.length > 8) fail('overlap.sets needs two to eight names');
    rows.forEach((r, i) => r.in.forEach((n) => { if (!sets.includes(n)) fail(`overlap.rows[${i}].in has "${n}". Known: ${sets.join(', ')}`); }));
    const letter = sets.map((_, i) => String.fromCharCode(65 + i));
    const sorted = rows.toSorted((a, b) => compare(b.value, a.value));
    const totals = sets.map((s) => sum(rows.filter((r) => r.in.includes(s)).map((r) => r.value)));
    const names = pairs(sets.map((s, i) => [`${c.look.charts ? `${letter[i]}  ` : ''}${flat(s)}`, `${fmt(totals[i])} in all`]), c.w);
    const max = most(rows.map((r) => r.value));
    const vw = maxWidth(rows.map((r) => fmt(r.value)));
    // Some looks use symbols two columns wide.
    const cw = maxWidth([c.g.full, c.g.empty]);
    const cells = (list) => list.map((t) => padEnd(t, cw)).join(' ');
    const lead = sets.length * (cw + 1) + 1;
    const room = Math.min(BAR_MAX, c.w - lead - vw - 2);
    if (!c.look.charts || room < 4) {
      return spaced([sorted.flatMap((r) => hang('', `${r.in.length ? r.in.map(flat).join(' + ') : 'none'}: ${fmt(r.value)}${r.label ? ` (${r.label})` : ''}`, c.w)), names]);
    }
    const words = maxWidth(sorted.map((r) => flat(r.label ?? '')));
    const beside = words && c.w - lead - vw - 4 - words >= 10;
    const bw = beside ? Math.min(BAR_MAX, c.w - lead - vw - 4 - words) : room;
    return [cells(letter).trimEnd(), ...sorted.flatMap((r) => {
      const dots = sets.map((s) => (r.in.includes(s) ? c.g.full : c.g.empty));
      const drawn = c.look.bars ? `${padEnd(bar(max ? r.value / max : 0, bw, c.g, false), bw)}  ` : '';
      const first = `${padEnd(cells(dots), lead)}${drawn}${padStart(fmt(r.value), vw)}`;
      return [first + (beside && r.label ? `  ${flat(r.label)}` : ''), ...(!beside && r.label ? hang(' '.repeat(lead), r.label, c.w) : [])];
    }), '', ...names];
  },
};

export const extra = { panels, flame, day, overlap, ridge, big, columns, quadrant, treemap, sequence, candles, spread, branches, track, qr };
