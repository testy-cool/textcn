// MDXCN graph components about dates: gantt, calendar, timer, countdown. All times are UTC.
import { bool, either, list, num, obj, oneOf, str, text, unit } from './schema.js';
import { padStart, wrap } from './text.js';
import { BAR_MAX, cellsIn, compare, ends, facts, fail, filled, fmt, hang, pairs, pct, percentOf, spaced } from './layout.js';
import { ASCII } from './themes.js';

const title = { title: str };
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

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
/** Minutes since midnight for a time such as 09:30. 24:00 is the end of the day. */
export function parseTime(value, path) {
  const [, h, m] = /^(\d{1,2}):(\d{2})$/.exec(value) ?? [];
  const minutes = h * 60 + Number(m);
  if (!(m < 60 && minutes <= 1440)) fail(`${path} must be a time such as 09:30, got "${value}"`);
  return minutes;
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
      if (compare(b, a) < 0) fail(`gantt.items[${n}] ends before it starts`);
      return { ...i, a, b };
    });
    const now = progress === undefined ? null : read(progress, 'gantt.progress');
    const lo = dated ? Math.min(...rows.map((r) => r.a)) : 0;
    const hi = dated ? Math.max(...rows.map((r) => r.b)) : 1;
    const say = dated ? (t) => (t % 86400000 ? moment(t) : day(t)) : (v) => `${fmt(percentOf(v, 10000))}%`;
    const at = (v, cells) => (hi === lo ? 0 : Math.round(((v - lo) / (hi - lo)) * cells));
    const w = Math.min(c.w, BAR_MAX);
    const cells = cellsIn(w, c.g.fill);
    const used = new Set();
    const bodies = rows.map((r) => {
      let [a, b] = [at(r.a, cells), at(r.b, cells)];
      // A partly done task needs a done cell and a left cell, however short it is.
      const least = r.complete > 0 && r.complete < 1 ? 2 : 1;
      while (b - a < least) { if (b < cells) b++; else a--; }
      const known = r.complete !== undefined;
      const n = known ? filled(r.complete, b - a) : 0;
      const rest = known ? c.g.left : c.g.planned;
      if (n) used.add('done');
      if (n < b - a) used.add(known ? 'left' : 'planned');
      return [
        // A bar shows by its own mark that the progress is unknown. Without bars, words say it.
        ...(known ? ends(r.label, `${pct(r.complete)} done`, w) : c.look.bars ? wrap(r.label, w) : ends(r.label, '% unknown', w)),
        ...(c.look.bars ? [c.g.track.repeat(a) + c.g.fill.repeat(n) + rest.repeat(b - a - n) + c.g.track.repeat(cells - b)] : []),
        ...wrap(compare(r.a, r.b) === 0 ? say(r.a) : `${say(r.a)} to ${say(r.b)}`, w),
      ];
    });
    const key = [['done', `${c.g.fill} done`], ['left', `${c.g.left} left`], ['planned', `${c.g.planned} scheduled, % unknown`]];
    return spaced([
      ...bodies,
      [
        ...(c.look.bars ? facts(key.filter(([k]) => used.has(k)).map(([, text]) => text), c.w) : []),
        ...(now === null ? [] : wrap(`Now: ${say(now)}`, c.w)),
        ...(ticks ? wrap(`Scale: ${ticks.join(', ')}`, c.w) : []),
      ],
    ]);
  },
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MARKERS = ['star', 'bracket', 'circled'];
/** The marker that is drawn. Brackets and circles need 28 columns, and circles are not ASCII. */
export const markerFor = (marker, c) => (c.w < 28 || (marker === 'circled' && c.g === ASCII) ? 'star' : marker);
export const markerKey = (marker, c) => ({ star: '*', bracket: '[ ]', circled: c.g.ring })[markerFor(marker, c)];
const circled = (d) => String.fromCodePoint(d <= 20 ? 0x245f + d : 0x323c + d);

/** Marks by label, as [label, Map of day to accent]. */
function grouped(marks) {
  const groups = new Map();
  for (const m of marks) {
    if (!groups.has(m.label)) groups.set(m.label, new Map());
    const days = groups.get(m.label);
    days.set(m.day, Boolean(m.accent || days.get(m.day)));
  }
  return [...groups];
}

const calendar = {
  schema: obj({ year: num, month: num }, {
    ...title, weekStartsOn: oneOf(0, 1), today: num, marks: list(obj({ day: num }, { label: str, accent: bool }), 0),
    marker: oneOf(...MARKERS), compact: bool, weekdays: bool,
  }),
  render: ({ year, month, weekStartsOn = 1, today, marks = [], marker = 'star', compact = false, weekdays = true }, c) => {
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
    const style = markerFor(marker, c);
    const sorted = [...marks].sort((a, b) => a.day - b.day);
    const groups = grouped(sorted);
    const dates = (days) => [...days].map(([d, accented]) => d + (accented ? ` ${c.g.mark}` : '')).join(', ');
    const accented = (days) => [...days].filter(([, a]) => a);
    let days;
    if (!c.look.charts) days = groups.map(([label, d]) => [label ?? c.words.marked, dates(d)]);
    else if (!compact) days = sorted.map((m) => [dates([[m.day, m.accent]]), m.label ?? c.words.marked]);
    // The grid already shows which days are marked. Only what it cannot show is written out.
    else if (groups.length === 1 && groups[0][0] !== undefined && groups[0][1].size > 1) {
      const [[label, d]] = groups;
      days = [[markerKey(marker, c), label], ...(accented(d).length ? [[dates(accented(d)), '']] : [])];
    } else {
      days = groups.map(([label, d]) => (label === undefined ? [dates(accented(d)), ''] : [dates(d), label])).filter(([d]) => d);
    }
    if (today !== undefined) days.unshift(c.look.charts ? [String(today), c.words.today] : [c.words.today, String(today)]);
    const notes = days.length ? pairs(days, c.w) : [];
    if (!c.look.charts) return [...head, ...notes];
    if (c.w < 21) {
      // No room for seven columns: one row per weekday with its dates.
      const rows = Array.from({ length: 7 }, (_, i) => {
        const wd = (i + weekStartsOn) % 7;
        const dates = [];
        for (let d = 1 + ((wd - first + 7) % 7); d <= count; d += 7) dates.push(`${d}${marked.has(d) ? '*' : ''}`);
        return hang(`${WEEKDAYS[wd].slice(0, 2)} `, dates.join(' '), c.w);
      });
      return spaced(compact ? [[...head, ...rows.flat()], notes] : [head, rows.flat(), notes]);
    }
    // 28 columns fit [18]. Without brackets as the marker they show today, unless that day is marked.
    const wide = c.w >= 28;
    const cw = wide ? 4 : 3;
    const box = (d) => {
      const n = String(d).padStart(2);
      if (marked.has(d) && style === 'bracket') return `[${n}]`;
      if (marked.has(d) && style === 'circled') return ` ${padStart(circled(d), 2)} `;
      if (wide && d === today && !marked.has(d) && style !== 'bracket') return `[${n}]`;
      return `${wide ? ' ' : ''}${n}${marked.has(d) ? '*' : ' '}`;
    };
    const lead = (first - weekStartsOn + 7) % 7;
    const slots = [...new Array(lead).fill(' '.repeat(cw)), ...Array.from({ length: count }, (_, i) => box(i + 1))];
    const names = Array.from({ length: 7 }, (_, i) => `${wide ? ' ' : ''}${WEEKDAYS[(i + weekStartsOn) % 7].slice(0, 2)} `);
    const weeks = [];
    for (let i = 0; i < slots.length; i += 7) weeks.push(slots.slice(i, i + 7).join(''));
    const grid = [...(weekdays ? [names.join('')] : []), ...weeks];
    return spaced(compact ? [[...head, ...grid], notes] : [head, grid, notes]);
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
