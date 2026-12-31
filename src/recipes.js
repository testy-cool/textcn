// Recipes: one input that becomes several components in one message. compose(props, c) returns blocks
// of { component, props }, or of { lines } it drew itself. c is the drawing context, so a recipe can fit the
// width and the preset.
import { bool, list, num, obj, oneOf, pos, str, text, whole } from './schema.js';
import { accent, compare, fail, facts, fmt, hang, ratio, show, subtract } from './layout.js';
import { maxWidth, padEnd, padStart, width, wrap } from './text.js';
import { MONTHS, markerKey, parseDate } from './time.js';

const note = (body, title) => ({ component: 'frame', props: { text: body, ...(title ? { title } : {}) } });

const workout = {
  description: 'Progress, totals, a calendar per month, monthly volume and milestones of a workout log. '
    + 'Shows the reported sessions and the distinct workout days, which are counted from the dates. A difference is pointed out, not corrected.',
  schema: obj({
    months: list(obj({
      month: { ...str, description: 'Such as 2026-10' },
      days: { ...list(num, 0), description: 'Days of the month with a workout. A repeated day is counted once' },
    }, { volume: { ...pos, description: 'Leave out when it is not known' } })),
  }, {
    title: str,
    sessions: { ...whole, description: 'Number of sessions as reported. Never adjust it to match the days' },
    progress: obj({ value: pos, target: pos }, { unit: str }),
    stats: list(obj({ label: str, value: text }, { accent: bool }), 0),
    volumeUnit: str,
    milestones: list(obj({ label: str }, { date: str, state: oneOf('done', 'now', 'next'), note: str }), 0),
    marker: oneOf('star', 'bracket', 'circled'),
    weekStartsOn: oneOf(0, 1),
    today: { ...str, description: 'ISO date, shown in its month when that month is given' },
  }),
  compose: ({ months: given, sessions, progress, stats = [], volumeUnit, milestones = [], marker = 'star', weekStartsOn = 1, today }, c) => {
    const at = 'workout-tracker';
    const w = c.words;
    if (today !== undefined) parseDate(today, `${at}.today`);
    const months = given.map((m, i) => {
      const [, year, month] = /^(\d{4})-(\d{2})$/.exec(m.month) ?? [];
      if (!(year >= 1583 && month >= 1 && month <= 12)) fail(`${at}.months[${i}].month must look like 2026-10, got "${m.month}"`);
      if (given.findIndex((x) => x.month === m.month) < i) fail(`${at}.months[${i}].month repeats ${m.month}`);
      const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
      m.days.forEach((d, n) => {
        if (!Number.isInteger(d) || d < 1 || d > last) fail(`${at}.months[${i}].days[${n}] must be a day from 1 to ${last}`);
      });
      return { ...m, year: Number(year), number: Number(month), days: [...new Set(m.days)].sort((a, b) => a - b) };
    }).sort((a, b) => a.year - b.year || a.number - b.number);
    const blocks = [];

    if (progress) {
      const { value, target, unit } = progress;
      if (compare(target, 0) === 0) fail(`${at}.progress.target must be above 0`);
      const caption = `${fmt(value)} of ${fmt(target)}${unit ? ` ${unit}` : ''}`;
      blocks.push(compare(value, target) > 0
        ? { component: 'bullet', props: { ...(unit ? { title: w.progress } : {}), items: [{ label: unit || w.progress, value, target }] } }
        : { component: 'meter', props: { title: w.progress, value: ratio(value, target), caption } });
    }

    const distinct = months.reduce((n, m) => n + m.days.length, 0);
    const totals = [
      ...(sessions === undefined ? [] : [{ value: sessions, label: w.sessions }]),
      { value: distinct, label: w.distinct },
      ...stats,
    ];
    blocks.push(c.look.dense
      ? note(facts(totals.map((s) => `${show(s.value)} ${accent(s, c)}`), c.w).join('\n'), w.totals)
      : { component: 'stat', props: { title: w.totals, items: totals } });
    if (sessions !== undefined && sessions !== distinct) {
      const [more, less] = compare(sessions, distinct) > 0 ? [sessions, distinct] : [distinct, sessions];
      blocks.push(note(w.differ(fmt(subtract(more, less)))));
    }

    const todayIn = (m) => (today?.slice(0, 7) === m.month ? Number(today.slice(8, 10)) : undefined);
    const name = (m) => `${MONTHS[m.number - 1]} ${m.year}`;
    if (c.look.charts) {
      const [first, ...rest] = months.map((m, i) => ({
        component: 'calendar',
        props: {
          year: m.year, month: m.number, weekStartsOn, marker, compact: true, weekdays: !(c.look.dense && i),
          marks: m.days.map((day) => ({ day })),
          ...(todayIn(m) ? { today: todayIn(m) } : {}),
        },
      }));
      first.props.title = `${w.days}, marked ${markerKey(marker, c)}`;
      blocks.push(first, ...rest);
    } else {
      const spell = ({ days }) => (days.length ? `${days.length} ${days.length === 1 ? 'day' : 'days'}: ${days.join(', ')}` : 'None');
      blocks.push({ component: 'faq', props: { title: w.days, items: months.map((m) =>
        ({ question: name(m), answer: spell(m) + (todayIn(m) ? `\n${w.today}: ${todayIn(m)}` : '') })) } });
    }

    const known = months.filter((m) => m.volume !== undefined);
    if (known.length) {
      const unknown = months.filter((m) => m.volume === undefined).map(name);
      const oneYear = months[0].year === months.at(-1).year;
      blocks.push({ component: 'rank', props: {
        title: w.volume + (volumeUnit ? ` (${volumeUnit})` : ''), order: 'given',
        items: known.map((m) => ({ label: MONTHS[m.number - 1].slice(0, c.look.charts ? 3 : undefined) + (oneYear ? '' : ` ${m.year}`), value: m.volume })),
      } });
      if (unknown.length) blocks.push(note(w.missing(unknown.join(', '))));
    }
    if (milestones.length) blocks.push({ component: 'timeline', props: { title: w.milestones, events: milestones } });
    return blocks;
  },
};

const oneLine = (v) => String(v ?? '').replace(/\n/g, ' ');

const decide = {
  description: 'Items grouped by what to do with each one, then one question. For a list the reader has to decide on.',
  schema: obj({
    groups: list(obj({
      title: { ...str, description: 'What to do with these items, in one or two plain words' },
      items: list(obj({ label: str }, { id: text, note: { ...str, description: 'A few words' } })),
    }, { mark: { ...str, description: 'One symbol before the title, such as ● or ✕. Left out in ASCII and in the accessible preset' } })),
  }, { title: str, question: { ...str, description: 'The one thing to answer' } }),
  compose: ({ groups, question }, c) => {
    const rows = groups.map((g) => g.items.map((r) => [r.id, r.label, r.note].map(oneLine)));
    const [ids, labels, notes] = [0, 1, 2].map((i) => maxWidth(rows.flat().map((r) => r[i])));
    const lead = ids ? ids + 2 : 0;
    const total = 2 + lead + labels + (notes ? 3 + notes : 0);
    const columns = c.look.charts && total <= c.w;
    const id = (v) => (ids ? `${padStart(v, ids)}  ` : '');
    const row = ([n, label, note]) => (columns
      ? [`  ${id(n)}${note ? `${padEnd(label, labels)}   ${note}` : label}`]
      : hang(id(n), label + (note ? `\n${note}` : ''), c.w));
    const symbols = c.g.rule === '─';
    const nameOf = ({ mark, title }) => oneLine(mark && symbols ? `${mark} ${title}` : title);
    // Lines after the titles all end at the widest row, or at column 24 when the rows are shorter.
    const edge = columns ? Math.min(c.w, Math.max(24, total, maxWidth(groups.map(nameOf)) + 4)) : c.w;
    const heading = (g) => {
      const name = nameOf(g);
      const left = edge - width(name) - 1;
      return left >= 3 && c.g.rule ? [`${name} ${c.g.rule.repeat(left)}`] : wrap(name, c.w);
    };
    const airy = columns && c.w >= 60 && !c.look.dense;
    const gap = c.look.dense ? [] : airy ? ['', ''] : [''];
    const parts = groups.map((g, i) => [...heading(g), ...(airy ? [''] : []), ...rows[i].flatMap(row)]);
    if (question) parts.push(hang(symbols ? `${c.g.now} ` : '', question, c.w));
    return [{ lines: parts.flatMap((p, i) => (i ? [...gap, ...p] : p)) }];
  },
};

export const recipes = { 'workout-tracker': workout, decide };
