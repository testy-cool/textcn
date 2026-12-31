// MDXCN graph components that draw quantities. Exact values are printed beside the marks.
import { bool, either, list, num, obj, oneOf, pos, str, text, unit, visualOnly } from './schema.js';
import { longestFitting, maxWidth, padEnd, padStart, width, wrap } from './text.js';
import {
  BAR_MAX, accent, add, bar, barRows, beside, calc, cellsIn, chunk, columns, compare, difference, facts, fail, filled, fmt, hang,
  heatKey, heatLevel, indent, least, most, pairs, pct, plotGrid, range, ratio, sameLength, show, shown, signed, spaced, spark,
  subtract, sum,
} from './layout.js';
import { parseDate, day } from './time.js';

const title = { title: str };
const palette = { palette: visualOnly(str) };

const stat = {
  schema: obj({ items: list(obj({ value: text, label: str }, { accent: bool })) }, title),
  render: ({ items }, c) => {
    const values = items.map((i) => show(i.value));
    const vw = maxWidth(values);
    const word = Math.max(...items.map((i) => longestFitting(accent(i, c), c.w)));
    // Too narrow beside the values: labels go below them, indented unless that would split a word.
    if (vw > c.w / 2 || word > c.w - vw - 2) {
      const by = word > c.w - 2 ? 0 : 2;
      return items.flatMap((i, n) => [...wrap(values[n], c.w), ...indent(wrap(accent(i, c), c.w - by), by)]);
    }
    return items.flatMap((i, n) => wrap(accent(i, c), c.w - vw - 2)
      .map((l, k) => `${padStart(k ? '' : values[n], vw)}  ${l}`));
  },
};

const kpi = {
  schema: obj({ value: text }, { ...title, label: str, hint: str, data: list(num) }),
  render: ({ value, label, hint, data }, c) => [
    ...wrap(show(value), c.w),
    ...facts([label, hint].filter(Boolean), c.w),
    ...(data ? ['', ...spark(data, c), ...wrap(range(data, c), c.w)] : []),
  ],
};

const rank = {
  schema: obj({ items: list(obj({ label: str, value: pos }, { display: str, accent: bool })) },
    { ...title, ...palette, order: oneOf('value', 'given'), max: { ...pos, description: 'Highest possible value. The rest of each bar is then drawn as empty' } }),
  render: ({ items, order = 'value', max: top }, c) => {
    const over = top === undefined ? -1 : items.findIndex((i) => compare(i.value, top) > 0);
    if (over >= 0) fail(`rank.items[${over}].value is above the max of ${fmt(top)}`);
    const max = top ?? Math.max(...items.map((i) => i.value));
    const sorted = order === 'given' ? items : items.toSorted((a, b) => compare(b.value, a.value));
    return barRows(sorted.map((i) => ({
      label: accent(i, c), value: i.display === undefined ? fmt(i.value) : shown(i.display, i.value),
      draw: (w) => bar(max ? i.value / max : 0, w, c.g, top !== undefined),
    })), c);
  },
};

const funnel = {
  schema: obj({ steps: list(obj({ label: str, value: pos }, { display: str })) }, { ...title, ...palette }),
  render: ({ steps }, c) => {
    const first = steps[0].value;
    if (!first) fail('funnel.steps[0].value must be above 0, later steps are a share of it');
    const over = steps.findIndex((s) => compare(s.value, first) > 0);
    if (over > 0) fail(`funnel.steps[${over}].value is larger than the first step. Use rank`);
    return barRows(steps.map((s, i) => ({
      label: s.label,
      value: (s.display === undefined ? fmt(s.value) : shown(s.display, s.value))
        + (i ? `  ${pct(ratio(s.value, first)).padStart(5)}` : c.w >= 40 ? ' '.repeat(7) : ''),
      draw: (w) => bar(s.value / first, w, c.g),
    })), c).map((l) => l.trimEnd());
  },
};

const slope = {
  schema: obj({ items: list(obj({ label: str, from: num, to: num }, { accent: bool })) },
    { ...title, fromLabel: text, toLabel: text }),
  render: ({ items, fromLabel, toLabel }, c) => {
    const [a, b, d] = [(i) => fmt(i.from), (i) => fmt(i.to), (i) => difference(i.to, i.from)]
      .map((f) => items.map(f));
    const [aw, bw, dw] = [a, b, d].map(maxWidth);
    const change = items.map((_, n) =>
      `${padStart(a[n], aw)} ${c.g.to} ${padStart(b[n], bw)}  ${padStart(d[n], dw)}`);
    const named = [fromLabel, toLabel].map((l) => l !== undefined);
    const head = named[0] && named[1] ? wrap(`${fromLabel} ${c.g.to} ${toLabel}, change`, c.w)
      : named[0] ? wrap(`From: ${fromLabel}`, c.w) : named[1] ? wrap(`To: ${toLabel}`, c.w) : [];
    const kw = maxWidth(items.map((i) => accent(i, c)));
    const inline = kw + 2 + width(change[0]) <= c.w && !items.some((i) => i.label.includes('\n'));
    return spaced([head, items.flatMap((i, n) => (inline ? [`${padEnd(accent(i, c), kw)}  ${change[n]}`]
      : [...wrap(accent(i, c), c.w), ...indent(facts([`${a[n]} ${c.g.to} ${b[n]}`, d[n]], c.w - 2))]))]);
  },
};

const bullet = {
  schema: obj({ items: list(obj({ label: str, value: pos, target: pos }, { accent: bool })) }, title),
  render: ({ items }, c) => {
    const rows = barRows(items.map((i) => ({
      label: accent(i, c), value: `${fmt(i.value)} ${c.g.of} ${fmt(i.target)}`,
      draw: (w) => {
        const max = Math.max(i.value, i.target);
        const cells = cellsIn(w, c.g.fill);
        let n = max ? filled(i.value / max, cells) : 0;
        let at = max ? Math.max(0, Math.ceil(calc((i.target / max) * cells)) - 1) : 0;
        // Rounding must not hide a miss or an overshoot.
        const against = compare(i.value, i.target);
        if (against > 0) at = Math.min(at, cells - 2);
        if (against < 0) n = Math.min(n, at - 1);
        return Array.from({ length: cells }, (_, k) => (k === at ? c.g.target : k < n ? c.g.fill : c.g.track)).join('');
      },
    })), c);
    return c.look.bars ? [...rows, '', ...wrap(`${c.g.target} target`, c.w)] : rows;
  },
};

const score = {
  schema: obj({ items: list(obj({ label: str, value: pos }, { max: pos, accent: bool })) }, title),
  render: ({ items }, c) => barRows(items.map((i, n) => {
    const max = i.max ?? 5;
    if (compare(i.value, max) > 0) fail(`score.items[${n}].value is above its max of ${max}`);
    if (!max) fail(`score.items[${n}].max must be above 0`);
    return {
      label: accent(i, c), value: c.g.of === '/' ? `${fmt(i.value)}/${fmt(max)}` : `${fmt(i.value)} ${c.g.of} ${fmt(max)}`,
      draw: (w) => {
        if (!Number.isInteger(max) || max * width(c.g.full) > w || max > 10) return bar(i.value / max, w, c.g);
        const halves = filled(i.value / max, max * 2);
        return c.g.full.repeat(halves >> 1) + c.g.half.repeat(halves & 1) + c.g.empty.repeat(max - ((halves + 1) >> 1));
      },
    };
  }), c, Math.min(10, Math.max(...items.map((i) => (i.max ?? 5) * width(c.g.full))))),
};

const waterfall = {
  schema: obj({ items: list(obj({ label: str, value: num }, { display: str })) }, title),
  render: ({ items }, c) => {
    if (items.length < 2) fail('waterfall.items needs a start and a result');
    let run = items[0].value;
    const spans = items.map((i, n) => {
      if (!n || n === items.length - 1) return [0, i.value];
      const from = run;
      run = add(run, i.value);
      return [from, run];
    });
    const lo = Math.min(...spans.flat());
    const hi = Math.max(...spans.flat());
    const gap = subtract(items.at(-1).value, run);
    const rows = barRows(items.map((i, n) => ({
      label: i.label,
      value: i.display !== undefined ? shown(i.display, i.value) : n && n < items.length - 1 ? signed(i.value) : fmt(i.value),
      draw: (w) => {
        const cells = cellsIn(w, c.g.fill);
        if (hi === lo || spans[n][0] === spans[n][1]) return c.g.track.repeat(cells);
        const at = (v) => Math.round(((v - lo) / (hi - lo)) * cells);
        let [a, b] = [at(Math.min(...spans[n])), at(Math.max(...spans[n]))];
        if (a === b) { a = Math.min(a, cells - 1); b = a + 1; }
        return c.g.track.repeat(a) + c.g.fill.repeat(b - a) + c.g.track.repeat(cells - b);
      },
    })), c);
    return [...rows, ...(gap ? ['', ...wrap(c.words.gap(fmt(run), signed(gap)), c.w)] : [])];
  },
};

/** Share out cells by largest remainder, at least one for anything above zero. */
export function shares(values, cells) {
  const total = values.reduce((a, b) => a + b, 0);
  const exact = values.map((v) => (total ? (v / total) * cells : 0));
  const out = exact.map((e, i) => (values[i] > 0 ? Math.max(1, Math.floor(e)) : 0));
  const sum = () => out.reduce((a, b) => a + b, 0);
  while (total && sum() !== cells) {
    const by = sum() < cells ? 1 : -1;
    const pick = exact.map((e, i) => [by * (e - out[i]), i])
      .filter(([, i]) => values[i] > 0 && (by > 0 || out[i] > 1)).sort((p, q) => q[0] - p[0])[0];
    if (!pick) break;
    out[pick[1]] += by;
  }
  return out;
}

const stack = {
  schema: obj({ rows: list(obj({ label: str, segments: list(obj({ label: str, value: pos })) })) }, { ...title, ...palette }),
  render: ({ rows }, c) => {
    const names = [...new Set(rows.flatMap((r) => r.segments.map((s) => s.label)))];
    return spaced(rows.map((r) => {
      const values = r.segments.map((s) => s.value);
      const total = sum(values);
      const cells = cellsIn(c.w, c.g.segments[0]);
      const head = wrap(r.label, c.w);
      const label = (s) => `${s.label} ${fmt(s.value)}${total && total !== 100 ? ` (${pct(ratio(s.value, total))})` : ''}`;
      // More parts than distinct fills, or than cells: one bar per part.
      if (!c.look.bars || names.length > c.g.segments.length || values.filter(Boolean).length > cells) {
        return [...head, ...barRows(r.segments.map((s) => ({
          label: s.label, value: label(s).slice(s.label.length + 1),
          draw: (w) => bar(total ? s.value / total : 0, w, c.g, false),
        })), c)];
      }
      const glyph = (s) => c.g.segments[names.indexOf(s.label)];
      const n = shares(values, cells);
      return [
        ...head,
        ...(total ? [r.segments.map((s, i) => glyph(s).repeat(n[i])).join('')] : []),
        ...facts(r.segments.map((s) => `${glyph(s)} ${label(s)}`), c.w),
      ];
    }));
  },
};

const sparkline = {
  schema: obj({ data: list(num) }, { ...title, caption: str }),
  render: ({ data, caption }, c) =>
    [...spark(data, c), ...wrap(range(data, c), c.w), ...(caption ? wrap(caption, c.w) : [])],
};

const plot = {
  schema: obj({ data: list(num) }, {
    ...title, labels: list(text), caption: str, style: oneOf('line', 'area'),
    height: { type: 'number', minimum: 2, maximum: 20 }, values: bool,
  }),
  render: ({ data, labels = [], caption, style = 'line', height = 5, values }, c) => {
    const names = labels.map(String);
    const each = () => pairs(data.map((v, i) => [names.length === data.length ? names[i] : String(i + 1), fmt(v)]), c.w, { right: c.look.charts });
    const summary = [...wrap(range(data, c), c.w), ...(caption ? wrap(caption, c.w) : [])];
    if (!c.look.charts) {
      const axis = names.length && names.length !== data.length ? wrap(`X axis: ${names.join(', ')}`, c.w) : [];
      return spaced([each(), [...axis, ...summary]]);
    }
    const area = style === 'area';
    const [lo, hi] = [least, most].map((f) => f(area ? [0, ...data] : data));
    const rows = Math.round(c.g.braille ? height : Math.max(height, 7));
    let aw = maxWidth([fmt(lo), fmt(hi)]);
    const axis = aw <= c.w / 3;
    if (!axis) aw = -1;
    // Phones may draw Braille from a fallback font about a quarter wider than the text.
    // Leave room for that, and do not rely on labels lining up below it.
    const loose = c.chat && c.g.braille;
    const cols = Math.min(Math.floor((c.w - aw - 1) * (loose ? 0.8 : 1)), 60);
    const { lines, rowOf } = plotGrid(data, { cols, rows, lo, hi, area }, c.g);
    const marks = new Map([[rowOf(lo), fmt(lo)], [rowOf(hi), fmt(hi)]]);
    const out = lines.map((l, i) => (axis ? `${padStart(marks.get(i) ?? '', aw)} ` : '') + l);

    let line = '';
    const fits = !(loose && names.length > 1) && names.every((n, i) => {
      if (n.includes('\n')) return false;
      const centre = names.length === 1 ? 0 : (i * (cols - 1)) / (names.length - 1);
      const at = i === 0 ? 0 : i === names.length - 1 ? cols - width(n) : Math.round(centre - (width(n) - 1) / 2);
      if (i && at <= width(line)) return false;
      line = padEnd(line, at) + n;
      return width(line) <= cols;
    });
    if (fits && names.length) out.push(' '.repeat(aw + 1) + line);
    const fromTo = !fits && names.length === 2;
    if (fromTo) out.push(...wrap(`${names[0]} to ${names[1]}`, c.w));
    const listed = values || (!fits && !fromTo && names.length === data.length);
    if (listed) out.push('', ...each());
    if (!fits && !fromTo && names.length !== data.length) out.push(...wrap(`X axis: ${names.join(', ')}`, c.w));
    return [...out, '', ...summary];
  },
};

const meter = {
  schema: obj({ value: unit }, { ...title, caption: str }),
  render: ({ value, caption }, c) => {
    const label = pct(value);
    if (!c.look.bars) return [label, ...(caption ? wrap(caption, c.w) : [])];
    const w = Math.min(c.w, BAR_MAX) - 7;
    return [`${bar(value, w, c.g)}  ${label}`, ...(caption ? wrap(caption, c.w) : [])];
  },
};

const waffle = {
  schema: obj({ value: unit }, { ...title, caption: str }),
  render: ({ value, caption }, c) => {
    if (!c.look.charts) return [pct(value), ...(caption ? wrap(caption, c.w) : [])];
    const n = filled(value, 100);
    const all = Array.from({ length: 100 }, (_, i) => (i < n ? c.g.fill : c.g.track));
    const gw = width(c.g.fill);
    const per = [10, 5].find((p) => p * gw <= c.w) ?? 5;
    const gap = gw === 1 && per * 2 - 1 <= c.w ? ' ' : '';
    return [...chunk(all, per).map((r) => r.join(gap)), pct(value), ...(caption ? wrap(caption, c.w) : [])];
  },
};

const cells = {
  schema: obj({ items: list(obj({ label: str, cells: list(list(either(oneOf(0, 1), bool))) })) }, title),
  render: ({ items }, c) => spaced(items.map((i) => {
    if (!c.look.charts) {
      return [...wrap(i.label, c.w), ...i.cells.flatMap((r, n) => {
        const on = r.flatMap((v, k) => (v ? [k + 1] : []));
        return hang('  ', `Row ${n + 1}, ${r.length} cells: ${on.length ? `filled ${on.join(', ')}` : 'none filled'}`, c.w);
      })];
    }
    const gw = width(c.g.fill);
    const long = Math.max(...i.cells.map((r) => r.length));
    const gap = gw === 1 && long * 2 - 1 <= c.w ? ' ' : '';
    const draw = (rows) => rows.map((r) => r.map((v) => (v ? c.g.fill : c.g.track)).join(gap));
    const per = Math.floor(c.w / gw);
    if (long <= per) return [...wrap(i.label, c.w), ...draw(i.cells)];
    // Rows longer than the line: one grid per range of columns, so cells stay under each other.
    const parts = Array.from({ length: Math.ceil(long / per) }, (_, n) => [n * per, Math.min(long, (n + 1) * per)]);
    return [...wrap(i.label, c.w), ...spaced(parts.map(([a, b]) => [
      ...wrap(b - a > 1 ? `Cells ${a + 1}-${b}` : `Cell ${b}`, c.w), ...draw(i.cells.map((r) => r.slice(a, b)))]))];
  })),
};

const series = obj({ label: str, values: list(pos) }, { size: visualOnly(str) });
const bars = {
  schema: obj({ from: series, to: series }, title),
  render: ({ from, to }, c) => {
    const every = [...from.values, ...to.values];
    const hi = Math.max(...every);
    const cw = maxWidth(every.map(fmt));
    const block = ({ label, values }) => (w) => [
      ...wrap(label, w),
      ...(cw > w ? values.flatMap((v) => wrap(fmt(v), w))
        : spaced(chunk(values, Math.floor((w + 1) / (cw + 1))).map((part) => [
          ...(c.look.bars ? columns(part, { lo: 0, hi, h: 4, cw, gap: 1 }, c.g) : []),
          part.map((v) => padStart(fmt(v), cw)).join(' '),
        ]))),
    ];
    const need = Math.max(from.values.length, to.values.length) * (cw + 1) - 1;
    const blocks = [block(from), block(to)];
    return (c.w - 3) / 2 >= Math.max(need, width(from.label), width(to.label))
      ? beside(blocks, Math.min(c.w, need * 2 + 3 + 2 * Math.max(0, maxWidth([from.label, to.label]) - need)))
      : spaced(blocks.map((b) => b(c.w)));
  },
};

const heatmap = {
  schema: obj({ columns: list(text), rows: list(obj({ label: text, values: list(pos) })) }, { ...title, ...palette }),
  render: ({ columns: cols, rows }, c) => {
    sameLength(rows.map((r) => r.values), cols.length, (i) => `heatmap.rows[${i}].values`);
    const all = rows.flatMap((r) => r.values);
    const max = most(all);
    const mark = (v) => c.g.heat[heatLevel(v, max)];
    const names = cols.map((n) => String(n).replace(/\n/g, ' '));
    const kw = maxWidth(rows.map((r) => String(r.label)));
    const cw = Math.max(width(c.g.heat[0]), maxWidth(names));
    const per = Math.floor((c.w - kw) / (cw + 1));
    // Too narrow for a grid: give the exact value next to each mark.
    if (!c.look.charts || per < Math.min(2, cols.length) || rows.some((r) => String(r.label).includes('\n'))) {
      return spaced([...rows.map((r) => [...wrap(String(r.label), c.w),
        ...indent(pairs(r.values.map((v, i) => [names[i], c.look.charts ? `${mark(v)} ${fmt(v)}` : fmt(v)]), c.w - 2))])]);
    }
    const blocks = chunk(names.map((_, i) => i), per).map((part) => [
      padEnd('', kw) + part.map((i) => ` ${padStart(names[i], cw)}`).join(''),
      ...rows.map((r) => padEnd(String(r.label), kw) + part.map((i) => ` ${padStart(mark(r.values[i]), cw)}`).join('')),
    ]);
    return spaced([...blocks, facts(heatKey(all, c.g), c.w)]);
  },
};

export const STATES = { ok: 'up', degraded: 'slow', down: 'down', none: 'unknown' };
/** "ok*20 down" as a list of 21 states. */
export function parseDays(raw, path) {
  const days = [raw].flat().flatMap((s) => s.split(/[\s,]+/).filter(Boolean)).flatMap((token) => {
    const [, name, n = '1'] = token.match(/^([a-z]+)(?:\*(\d{1,4}))?$/) ?? [];
    if (!Object.hasOwn(STATES, name ?? '')) fail(`${path} has "${token}". Use ok, degraded, down or none, with *N to repeat`);
    return new Array(Number(n)).fill(name);
  });
  if (!days.length) fail(`${path} is empty`);
  if (days.length > 3660) fail(`${path} has ${days.length} days, the limit is 3,660`);
  return days;
}
const uptime = {
  schema: obj({ days: either(str, list(str)) }, { ...title, from: text, to: text }),
  render: ({ days: raw, from, to }, c) => {
    const days = parseDays(raw, 'uptime.days');
    const count = (s) => days.filter((d) => d === s).length;
    const known = days.length - count('none');
    const per = Math.max(1, Math.min(30, cellsIn(c.w, c.g.up)));
    const name = { ok: 'up', degraded: 'slow', down: 'down', none: 'no data' };
    const runs = [];
    days.forEach((d, i) => { if (runs.at(-1)?.d === d) runs.at(-1).to = i + 1; else runs.push({ d, at: i + 1, to: i + 1 }); });
    return [
      ...(c.look.charts ? chunk(days, per).map((r) => r.map((d) => c.g[STATES[d]]).join(''))
        : runs.flatMap((r) => wrap(`Day ${r.at === r.to ? r.at : `${r.at} to ${r.to}`}: ${name[r.d]}`, c.w))),
      ...(from !== undefined || to !== undefined ? wrap([from, to].filter((v) => v !== undefined).join(' to '), c.w) : []),
      '',
      ...(known ? wrap(`${pct(count('ok') / known)} up`, c.w) : []),
      ...facts(Object.keys(STATES).filter(count).map((s) => `${c.look.charts ? `${c.g[STATES[s]]} ` : ''}${name[s]} ${count(s)}`), c.w),
    ];
  },
};

const DAY = 86400000;
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const activity = {
  schema: obj({ days: list(obj({ date: str, count: pos })) }, { ...title, ...palette, weekStartsOn: oneOf(0, 1), caption: str }),
  render: ({ days, weekStartsOn = 1, caption }, c) => {
    const counts = new Map();
    days.forEach((d, i) => {
      const t = parseDate(d.date, `activity.days[${i}].date`);
      if (t % DAY) fail(`activity.days[${i}].date must be a day such as 2026-06-01`);
      if (counts.has(t)) fail(`activity.days[${i}].date repeats ${d.date}`);
      counts.set(t, d.count);
    });
    const times = [...counts.keys()].sort((a, b) => a - b);
    const start = times[0] - ((new Date(times[0]).getUTCDay() - weekStartsOn + 7) % 7) * DAY;
    const weeks = Math.floor((times.at(-1) - start) / (7 * DAY)) + 1;
    if (weeks > 530) fail('activity.days spans more than ten years');
    const values = [...counts.values()];
    const max = most(values);
    const gw = width(c.g.heat[0]);
    const per = Math.floor((c.w - 3) / (gw + 1));
    const blocks = chunk(Array.from({ length: weeks }, (_, i) => start + i * 7 * DAY), per).flatMap((part) => {
      const first = times.find((t) => t >= part[0]);
      const last = times.findLast((t) => t < part.at(-1) + 7 * DAY);
      if (first === undefined || first > last) return []; // no data in these weeks
      return [[
        ...wrap(first === last ? day(first) : `${day(first)} to ${day(last)}`, c.w),
        ...Array.from({ length: 7 }, (_, r) => WEEK[(r + weekStartsOn) % 7] + part.map((w) => {
          const v = counts.get(w + r * DAY);
          return ` ${v === undefined ? ' '.repeat(gw) : c.g.heat[heatLevel(v, max)]}`;
        }).join('')),
      ]];
    });
    const best = times.find((t) => compare(counts.get(t), max) === 0);
    return spaced([
      ...(c.look.charts ? [...blocks, facts(heatKey(values, c.g), c.w)] : [pairs(times.map((t) => [day(t), fmt(counts.get(t))]), c.w)]),
      wrap(`Total ${fmt(sum(values))}, most ${fmt(max)} on ${day(best)}`, c.w),
      caption ? wrap(caption, c.w) : [],
    ]);
  },
};

export const charts = {
  stat, kpi, rank, funnel, slope, bullet, score, waterfall, stack, spark: sparkline, plot, meter,
  waffle, cells, bars, heatmap, activity, uptime,
};
