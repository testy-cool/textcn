// MDXCN graph components about dates: gantt, calendar, timer, countdown. All times are UTC.
import { bool, either, list, num, obj, oneOf, str, text, unit } from './schema.js';
import { wrap } from './text.js';
import { BAR_MAX, calc, cellsIn, ends, facts, fail, filled, fmt, hang, pairs, pct, spaced } from './layout.js';

const title = { title: str };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const ISO = /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/;
/** Milliseconds for an ISO date, or a date and time that states its offset. */
export function parseDate(value, path) {
  const m = ISO.exec(value);
  const t = m ? Date.parse(value) : NaN;
  if (Number.isNaN(t) || Number(m[3]) > new Date(Date.UTC(Number(m[1]), Number(m[2]), 0)).getUTCDate()) {
    fail(`${path} must be an ISO date such as 2026-06-01 or 2026-06-01T09:00Z, got "${value}"`);
  }
  return t;
}
export function day(t) {
  const d = new Date(t);
  return `${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

// Minutes, then seconds and milliseconds only when they are not zero.
const moment = (t) => {
  const iso = new Date(t).toISOString();
  const cut = t % 60000 === 0 ? 16 : t % 1000 === 0 ? 19 : 23;
  return `${iso.slice(0, cut).replace('T', ' ')} UTC`;
};

const point = either(unit, str);
const gantt = {
  schema: obj({ items: list(obj({ label: str, start: point, end: point }, { complete: unit })) },
    { ...title, progress: point, ticks: list(text) }),
  render: ({ items, progress, ticks }, c) => {
    const dated = typeof items[0].start === 'string';
    const read = (v, path) => {
      if ((typeof v === 'string') !== dated) fail(`${path} must use the same kind of value as items[0].start`);
      return dated ? parseDate(v, path) : v;
    };
    const rows = items.map((i, n) => {
      const [a, b] = [read(i.start, `gantt.items[${n}].start`), read(i.end, `gantt.items[${n}].end`)];
      if (b < a) fail(`gantt.items[${n}] ends before it starts`);
      return { ...i, a, b };
    });
    const now = progress === undefined ? null : read(progress, 'gantt.progress');
    const lo = dated ? Math.min(...rows.map((r) => r.a)) : 0;
    const hi = dated ? Math.max(...rows.map((r) => r.b)) : 1;
    const say = dated ? (t) => (t % 86400000 ? moment(t) : day(t)) : (v) => `${fmt(calc(v * 100))}%`;
    const at = (v, cells) => (hi === lo ? 0 : Math.round(((v - lo) / (hi - lo)) * cells));
    const w = Math.min(c.w, BAR_MAX);
    const cells = cellsIn(w, c.g.fill);
    const bodies = rows.map((r) => {
      let [a, b] = [at(r.a, cells), at(r.b, cells)];
      // A partly done task needs a done cell and a left cell, however short it is.
      const least = r.complete > 0 && r.complete < 1 ? 2 : 1;
      while (b - a < least) { if (b < cells) b++; else a--; }
      const n = filled(r.complete ?? 0, b - a);
      return [
        ...(r.complete === undefined ? wrap(r.label, w) : ends(r.label, `${pct(r.complete)} done`, w)),
        c.g.track.repeat(a) + c.g.fill.repeat(n) + c.g.left.repeat(b - a - n) + c.g.track.repeat(cells - b),
        ...wrap(r.a === r.b ? say(r.a) : `${say(r.a)} to ${say(r.b)}`, w),
      ];
    });
    return spaced([
      ...bodies,
      [
        ...facts([`${c.g.fill} done`, `${c.g.left} left`], c.w),
        ...(now === null ? [] : wrap(`Now: ${say(now)}`, c.w)),
        ...(ticks ? wrap(`Scale: ${ticks.join(', ')}`, c.w) : []),
      ],
    ]);
  },
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const calendar = {
  schema: obj({ year: num, month: num }, {
    ...title, weekStartsOn: oneOf(0, 1), today: num, marks: list(obj({ day: num }, { label: str, accent: bool }), 0),
  }),
  render: ({ year, month, weekStartsOn = 1, today, marks = [] }, c) => {
    if (!Number.isInteger(year) || year < 1583 || year > 9999) fail('calendar.year must be a whole number from 1583 to 9999');
    if (!Number.isInteger(month) || month < 1 || month > 12) fail('calendar.month must be 1 to 12');
    const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const inMonth = (d, path) => {
      if (!Number.isInteger(d) || d < 1 || d > count) fail(`${path} must be a day from 1 to ${count}`);
    };
    marks.forEach((m, i) => inMonth(m.day, `calendar.marks[${i}].day`));
    if (today !== undefined) inMonth(today, 'calendar.today');
    const head = wrap(`${MONTHS[month - 1]} ${year}`, c.w);
    const marked = new Set(marks.map((m) => m.day));
    const days = [...marks].sort((a, b) => a.day - b.day)
      .map((m) => [m.day + (m.accent ? ` ${c.g.mark}` : ''), m.label ?? 'marked']);
    if (today !== undefined) days.unshift([String(today), 'today']);
    const notes = days.length ? pairs(days, c.w) : [];
    if (c.w < 21) {
      // No room for seven columns: one row per weekday with its dates.
      const rows = Array.from({ length: 7 }, (_, i) => {
        const wd = (i + weekStartsOn) % 7;
        const dates = [];
        for (let d = 1 + ((wd - first + 7) % 7); d <= count; d += 7) dates.push(`${d}${marked.has(d) ? '*' : ''}`);
        return hang(`${WEEKDAYS[wd].slice(0, 2)} `, dates.join(' '), c.w);
      });
      return spaced([head, rows.flat(), notes]);
    }
    // 28 columns fit [18] for today. Below that, today is only in the list under the month.
    const wide = c.w >= 28;
    const cw = wide ? 4 : 3;
    const box = (d) => {
      const n = String(d).padStart(2);
      if (wide && d === today) return `[${n}]`;
      return `${wide ? ' ' : ''}${n}${marked.has(d) ? '*' : ' '}`;
    };
    const lead = (first - weekStartsOn + 7) % 7;
    const slots = [...new Array(lead).fill(' '.repeat(cw)), ...Array.from({ length: count }, (_, i) => box(i + 1))];
    const names = Array.from({ length: 7 }, (_, i) => `${wide ? ' ' : ''}${WEEKDAYS[(i + weekStartsOn) % 7].slice(0, 2)} `);
    const weeks = [];
    for (let i = 0; i < slots.length; i += 7) weeks.push(slots.slice(i, i + 7).join(''));
    return spaced([head, [names.join(''), ...weeks], notes]);
  },
};

/** Whole units, largest first. Seconds appear only below an hour. */
function span(ms) {
  const s = Math.floor(ms / 1000);
  const [d, h, m] = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60];
  if (d) return `${fmt(d)}d ${h}h ${m}m`;
  if (h) return `${h}h ${m}m`;
  return m ? `${m}m ${s % 60}s` : `${s}s`;
}

// The now option wins over the time in the data.
const clock = (value, c, path) => {
  const own = value === undefined ? c.now : parseDate(value, path);
  return c.fixed ? c.now : own;
};
/** The computer's clock in whole seconds, but never before a moment that has already passed. */
const live = (value, c, now, then = 0) =>
  (c.fixed || value !== undefined ? now : Math.max(Math.floor(now / 1000) * 1000, Math.min(then, now)));
const timer = {
  schema: obj({}, { ...title, kind: oneOf('elapsed', 'ago', 'clock'), at: str, now: str, caption: str }),
  render: ({ kind = 'elapsed', at, now: fixed, caption }, c) => {
    const read = clock(fixed, c, 'timer.now');
    const tail = caption ? wrap(caption, c.w) : [];
    if (kind === 'clock') return [...wrap(moment(live(fixed, c, read)), c.w), ...tail];
    if (at === undefined) fail('timer.at is missing');
    const then = parseDate(at, 'timer.at');
    const now = live(fixed, c, read, then);
    if (then > now) fail('timer.at is in the future. Use countdown');
    return spaced([
      [...wrap(span(now - then) + (kind === 'ago' ? ' ago' : ''), c.w), ...tail],
      pairs([['Since', moment(then)], ['As of', moment(now)]], c.w),
    ]);
  },
};

const countdown = {
  schema: obj({ to: str }, { ...title, now: str, done: str, caption: str }),
  render: ({ to, now: fixed, done = 'done', caption }, c) => {
    const end = parseDate(to, 'countdown.to');
    const now = live(fixed, c, clock(fixed, c, 'countdown.now'), end);
    const over = end <= now;
    return spaced([
      over ? wrap(caption ? `${caption}: ${done}` : done, c.w) : [...wrap(span(end - now), c.w), ...(caption ? wrap(caption, c.w) : [])],
      pairs([[over ? 'Ended' : 'Ends', moment(end)], ['As of', moment(now)]], c.w),
    ]);
  },
};

export const time = { gantt, calendar, timer, countdown };
