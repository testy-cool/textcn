// Blocks: whole screens made of components. Each one is a recipe that places its data in panels, which stand
// side by side in a wide message and below each other in a narrow one.
import { bool, list, num, obj, oneOf, pos, str, text, unit } from './schema.js';
import { STATES, parseDays } from './charts.js';
import { bar, compare, fail, fmt, pct, ratio, show, subtract, signed, sum } from './layout.js';
import { width } from './text.js';
import { parseTime } from './time.js';

const wide = (c) => c.w >= 60 && c.look.charts;
const panel = (title, component, props, span) => ({ title, component, props, ...(span ? { span } : {}) });
const bullets = (title, items, span) => ({ title, list: items, ...(span ? { span } : {}) });
/** Leaves out panels without data. null when nothing is left. */
const place = (all) => {
  const rows = all.map((r) => r.filter(Boolean)).filter((r) => r.length);
  return rows.length ? { component: 'panels', props: { rows } } : null;
};
const say = (body) => ({ component: 'frame', props: { text: body } });
const ask = (question, c) => (question ? [say(c.g.rule === '─' ? `${c.g.now} ${question}` : question)] : []);
/** A short bar and its percentage. Only the percentage when the look has no bars. */
const gauge = (share, c) => `${c.look.bars ? `${bar(share, wide(c) ? 14 : 10, c.g)} ` : ''}${pct(share)}`;
const number = obj({ label: str, value: text }, { hint: str });
/** Number cards: one panel each when there is room, one list on a phone. */
const cards = (numbers, c) => (!numbers?.length ? []
  : wide(c) && numbers.length <= 4 ? [numbers.map((n) => panel(n.label, 'big', { value: n.value, ...(n.hint ? { label: n.hint } : {}) }))]
    : [[panel('NUMBERS', 'stat', { items: numbers.map((n) => ({ value: n.value, label: n.label + (n.hint ? `, ${n.hint}` : '') })) })]]);

const agents = {
  description: 'What a group of agents or people is doing: who waits for you, who works, what is done. Also how much of each limit is used.',
  schema: obj({ agents: list(obj({ name: str, task: str, state: oneOf('needs you', 'working', 'done', 'idle') }, { time: str })) },
    { title: str, limits: list(obj({ label: str, used: unit })), question: str }),
  compose: ({ agents: all, limits, question }, c) => {
    const of = (state) => all.filter((a) => a.state === state);
    const urgent = question && of('needs you').length;
    const rows = (state) => of(state).length && panel(`${state.toUpperCase()} (${of(state).length})`, 'spec',
      { rows: of(state).map((a) => ({ label: a.name, value: a.task + (a.time ? ` (${a.time})` : '') })) });
    const used = limits && panel('LIMITS', 'spec', { rows: limits.map((l) => ({ label: l.label, value: gauge(l.used, c) })) });
    return [place([[of('needs you').length && { ...rows('needs you'), strong: true, ...(question ? { footer: question } : {}) }], [rows('working')], [rows('done'), used], [rows('idle')]]), ...(urgent ? [] : ask(question, c))];
  },
};

const CHECKS = { pass: ['✓', 'Passed:'], fail: ['✕', 'Failed:'], wait: ['○', 'Running:'] };
const pullRequest = {
  description: 'A pull request on one screen: what it does, its checks, the files it changes and what you have to decide.',
  schema: obj({ title: str, number: text, branch: str }, {
    base: str, summary: list(str), checks: list(obj({ label: str, state: oneOf('pass', 'fail', 'wait') })),
    files: list(obj({ label: str, added: pos, removed: pos })), question: str,
  }),
  compose: ({ number: id, branch, base = 'main', summary, checks, files, question }, c) => {
    const total = (k) => fmt(sum(files.map((f) => f[k])));
    const rich = c.g.columns.length > 2 && c.look.charts;
    const failed = checks?.filter((k) => k.state === 'fail').length;
    return [
      say(`#${id}  ${branch} ${c.g.arrow} ${base}`),
      place([
        [summary && bullets('WHAT IT DOES', summary)],
        [checks && panel(failed ? `CHECKS, ${failed} FAILED` : 'CHECKS', 'frame', { text: checks.map((k) => `${CHECKS[k.state][rich ? 0 : 1]} ${k.label}`).join('\n') }),
          files && panel(`FILES  +${total('added')} -${total('removed')}`, 'spec', { rows: files.map((f) => ({ label: f.label, value: `+${fmt(f.added)} -${fmt(f.removed)}` })) })],
      ]),
      ...ask(question, c),
    ];
  },
};

const status = {
  description: 'Whether services are up: one line per service with its last days, then what went wrong.',
  schema: obj({ services: list(obj({ label: str, days: { ...str, description: 'Oldest first, such as "ok*20 down ok*9"' } }, { note: str })) },
    { title: str, incidents: list(obj({ label: str }, { date: str, state: oneOf('done', 'now', 'next'), note: str })) }),
  compose: ({ services, incidents }, c) => {
    const days = services.map((s, i) => parseDays(s.days, `status.services[${i}].days`));
    const now = (state) => services.filter((_, i) => days[i].at(-1) === state).map((s) => s.label);
    const [down, slow] = [now('down'), now('degraded')];
    const problems = [down.length && `Down: ${down.join(', ')}`, slow.length && `Slow: ${slow.join(', ')}`].filter(Boolean);
    const longest = Math.max(...days.map((d) => d.length));
    const strip = wide(c) && longest + Math.max(...services.map((s) => width(s.label))) + 14 <= c.w;
    return [
      say(problems.length ? problems.join("\n") : services.length === 1 ? `${services[0].label} is up` : `All ${services.length} services are up`),
      place([
        [panel(strip ? `LAST ${longest} DAYS` : 'SERVICES', 'spec', { rows: services.map((s, i) => {
          const known = days[i].filter((d) => d !== 'none').length;
          const up = known ? `${pct(days[i].filter((d) => d === 'ok').length / known)} up` : 'no data';
          return { label: s.label, value: strip ? `${days[i].map((d) => c.g[STATES[d]]).join('')} ${up}` : up, ...(s.note ? { note: s.note } : {}) };
        }) })],
        [incidents && panel('WHAT HAPPENED', 'timeline', { events: incidents })],
      ]),
    ];
  },
};

const benchmark = {
  description: 'Tools or models tested on the same cases: the best one, how many cases each passed, how long they took and what they cost.',
  schema: obj({ total: { ...pos, description: 'Number of cases' }, tools: list(obj({ label: str, passed: pos }, { times: list(num), cost: text })) },
    { title: str, unit: { ...str, description: 'Unit of times, such as ms' }, note: str }),
  compose: ({ total, tools, unit: u, note }, c) => {
    if (compare(total, 0) === 0) fail('benchmark.total must be above 0');
    tools.forEach((t, i) => { if (compare(t.passed, total) > 0) fail(`benchmark.tools[${i}].passed is above the total of ${fmt(total)}`); });
    const best = tools.reduce((a, b) => (compare(b.passed, a.passed) > 0 ? b : a));
    const timed = tools.filter((t) => t.times);
    const priced = tools.filter((t) => t.cost !== undefined);
    return [place([
      [panel('BEST', 'big', { value: pct(ratio(best.passed, total)), label: best.label }, 2),
        panel(`PASSED, OF ${fmt(total)}`, 'rank', { max: total, items: tools.map((t) => ({ label: t.label, value: t.passed })) }, 3)],
      [timed.length && panel('TIME', 'spread', { ...(u ? { unit: u } : {}), items: timed.map((t) => ({ label: t.label, values: t.times })) })],
      [priced.length && panel('COST', 'spec', { rows: priced.map((t) => ({ label: t.label, value: show(t.cost) })) }), note && panel('NOTE', 'frame', { text: note })],
    ])];
  },
};

const price = obj({ open: num, high: num, low: num, close: num });
const stock = {
  description: 'One stock: the last price, its change, the candles, key facts and news.',
  schema: obj({ title: { ...str, description: 'Symbol or name' }, candles: list(price) }, { labels: list(text), facts: list(obj({ label: str, value: text })), news: list(str) }),
  compose: ({ candles, labels, facts, news }) => {
    const [last, before] = [candles.at(-1).close, candles.at(-2)?.close];
    const change = before === undefined ? undefined : subtract(last, before);
    const percent = before > 0 ? ` (${change > 0 ? '+' : ''}${fmt(Math.round((change / before) * 1000) / 10)}%)` : '';
    return [place([
      [panel('LAST PRICE', 'big', { value: last, ...(change === undefined ? {} : { label: `${signed(change)}${percent}` }) }),
        facts && panel('FACTS', 'spec', { rows: facts })],
      [panel('CHART', 'candles', { candles, ...(labels ? { labels } : {}) }, 3), news && bullets('NEWS', news, 2)],
    ])];
  },
};

const today = {
  description: 'A day at a glance: a few numbers, what is planned at what time, and what is still to do.',
  schema: obj({}, {
    title: str, numbers: list(number), plan: list(obj({ label: str }, { date: { ...str, description: 'Time, such as 09:30' }, state: oneOf('done', 'now', 'next'), note: str })),
    tasks: list(obj({ label: str }, { done: bool, note: str })), note: str,
  }),
  compose: ({ numbers, plan, tasks, note }, c) => {
    if (!numbers && !plan && !tasks && !note) fail('today needs numbers, plan, tasks or note');
    return [place([
      ...cards(numbers, c),
      [plan && panel('PLAN', 'timeline', { events: plan }),
        tasks && panel(`TO DO, ${tasks.filter((t) => !t.done).length} LEFT`, 'check', { items: tasks })],
      [note && panel('NOTE', 'frame', { text: note })],
    ])];
  },
};

const KINDS = ['added', 'changed', 'fixed', 'removed'];
const release = {
  description: 'A new version: its number, what was added, changed and fixed, and the commits behind it.',
  schema: obj({ version: text }, {
    title: str, date: str, numbers: list(number), ...Object.fromEntries(KINDS.map((k) => [k, list(str)])),
    commits: list(obj({ label: str }, { branch: str, id: text, merge: str })),
  }),
  compose: ({ version, date, numbers, commits, ...rest }, c) => {
    const kinds = KINDS.filter((k) => rest[k]).map((k) => bullets(k.toUpperCase(), rest[k]));
    const first = panel('VERSION', 'big', { value: String(version), ...(date ? { label: date } : {}) });
    const more = wide(c) && (numbers?.length ?? 0) <= 2 ? cards(numbers, c)[0] ?? [] : null;
    return [place([
      ...(more ? [[first, ...more]] : [[first], ...cards(numbers, c)]),
      kinds.slice(0, 2), kinds.slice(2),
      [commits && panel('HISTORY', 'branches', { commits })],
    ])];
  },
};

const machine = {
  description: 'One computer: processor and memory now, what fills the disk, and what uses the most.',
  schema: obj({ cpu: { ...list(pos), description: 'Percent, oldest first' }, memory: obj({ used: pos, total: pos }) }, {
    title: str, unit: { ...str, description: 'Unit of memory and disk. Default GB' }, disk: list(obj({ label: str, value: pos })),
    top: { ...list(obj({ label: str, value: pos })), description: 'Programs and their percent of the processor' },
  }),
  compose: ({ cpu, memory, unit: u = 'GB', disk, top }, c) => {
    if (compare(memory.total, 0) === 0) fail('machine.memory.total must be above 0');
    if (compare(memory.used, memory.total) > 0) fail('machine.memory.used is above the total');
    return [place([
      [panel('PROCESSOR', 'kpi', { value: `${fmt(cpu.at(-1))}%`, data: cpu }),
        panel('MEMORY', 'frame', { text: `${gauge(ratio(memory.used, memory.total), c)}\n${fmt(memory.used)} of ${fmt(memory.total)} ${u}\n${fmt(subtract(memory.total, memory.used))} ${u} free` })],
      [disk && panel('DISK', 'treemap', { items: disk, unit: u, height: 10 })],
      [top && panel('USES THE MOST, IN % OF ALL', 'rank', { max: 100, items: top })],
    ])];
  },
};

const overnight = {
  description: 'What ran while you slept: totals, what waits for you, when each run worked, what is ready and what it cost.',
  schema: obj({ from: { ...str, description: 'Such as 23:00' }, to: str, runs: list(obj({ label: str, start: str, end: str, state: { ...str, description: 'One word, such as done or failed' } })) }, {
    title: str, numbers: list(number), needs: list(obj({ label: str, text: str })), question: str,
    ready: list(obj({ label: str }, { value: text })), cost: list(obj({ label: str, value: pos })), currency: str,
  }),
  compose: ({ from, to, runs, numbers, needs, question, ready, cost, currency = '$' }, c) => {
    const begin = parseTime(from, 'overnight.from');
    const after = (t, path) => { const m = parseTime(t, path); return m < begin ? m + 1440 : m; };
    const end = after(to, 'overnight.to');
    if (end === begin) fail('overnight.to must differ from overnight.from');
    const cells = 32;
    const strip = wide(c) && Math.max(...runs.map((r) => width(r.label) + width(r.state))) + cells + 8 <= c.w;
    const rows = runs.map((r, i) => {
      const [a, b] = ['start', 'end'].map((k) => after(r[k], `overnight.runs[${i}].${k}`));
      if (b < a || b > end) fail(`overnight.runs[${i}] must lie between ${from} and ${to}`);
      const at = (m) => Math.round(((m - begin) / (end - begin)) * cells);
      const [x, y] = [Math.min(at(a), cells - 1), Math.max(at(b), at(a) + 1)];
      return { label: r.label, value: strip ? `${c.g.track.repeat(x)}${c.g.fill.repeat(Math.min(cells, y) - x)}${c.g.track.repeat(cells - Math.min(cells, y))} ${r.state}` : `${r.start} to ${r.end}, ${r.state}` };
    });
    const total = cost && sum(cost.map((k) => k.value));
    return [place([
      ...cards(numbers, c),
      [needs && { ...panel(`NEEDS YOU (${needs.length})`, 'spec', { rows: needs.map((n) => ({ label: n.label, value: n.text })) }), strong: true, ...(question ? { footer: question } : {}) }],
      [panel(`RUNS, ${from} TO ${to}`, 'spec', { rows })],
      [ready && panel(`READY (${ready.length})`, 'spec', { rows: ready.map((r) => ({ label: r.label, value: r.value === undefined ? '' : show(r.value) })) }),
        cost && panel(`COST, ${currency}${fmt(total)} IN ALL`, 'rank', { items: cost })],
    ]), ...(needs ? [] : ask(question, c))];
  },
};

const crawl = {
  description: 'One scrape of a site: how many pages arrived, why the others failed, how speed changed, and the likely cause.',
  schema: obj({ ok: pos, failed: list(obj({ label: str, value: pos })) }, {
    title: str, numbers: list(number), unit: str, times: { ...list(obj({ label: str, values: list(num) })), description: 'Response times per hour or per proxy' },
    paths: { ...list(obj({ label: str, value: pos })), description: 'Percent of failed requests per path' }, cause: str,
  }),
  compose: ({ ok, failed, numbers, unit: u, times, paths, cause }, c) => {
    const total = sum([ok, ...failed.map((f) => f.value)]);
    if (compare(total, 0) === 0) fail('crawl needs at least one request');
    const first = panel('DELIVERED', 'big', { value: pct(ratio(ok, total)), label: `${fmt(ok)} of ${fmt(total)}` });
    const more = wide(c) && (numbers?.length ?? 0) <= 2 ? cards(numbers, c)[0] ?? [] : null;
    return [place([
      ...(more ? [[first, ...more]] : [[first], ...cards(numbers, c)]),
      [panel('WHERE THEY WENT', 'rank', { max: total, order: 'given', items: [{ label: 'Delivered', value: ok }, ...failed] })],
      [times && panel('SPEED', 'ridge', { items: times, ...(u ? { unit: u } : {}) })],
      [paths && panel('FAILED, IN % OF EACH PATH', 'rank', { max: 100, items: paths }), cause && panel('LIKELY CAUSE', 'frame', { text: cause })],
    ])];
  },
};

const budget = {
  description: 'A month of money: in, out and left, each category against its cap, and the bills still to come.',
  schema: obj({ income: pos, categories: list(obj({ label: str, spent: pos, cap: pos })) }, { title: str, currency: str, bills: list(obj({ label: str, value: pos }, { date: str })), note: str }),
  compose: ({ income, categories, currency, bills, note }, c) => {
    const spent = sum(categories.map((k) => k.spent));
    const over = categories.filter((k) => compare(k.spent, k.cap) > 0);
    const money = (v) => `${fmt(v)}${currency ? ` ${currency}` : ''}`;
    return [place([
      ...cards([{ label: 'IN', value: income }, { label: 'OUT', value: spent }, { label: 'LEFT', value: subtract(income, spent) }].map((n) => ({ ...n, ...(currency ? { hint: currency } : {}) })), c),
      [over.length && { ...panel('OVER THE CAP', 'spec', { rows: over.map((k) => ({ label: k.label, value: `${money(subtract(k.spent, k.cap))} too much` })) }), strong: true }],
      [panel('SPENT AGAINST THE CAP', 'bullet', { items: categories.map((k) => ({ label: k.label, value: k.spent, target: k.cap })) })],
      [bills && panel(`BILLS TO COME, ${money(sum(bills.map((b) => b.value)))}`, 'spec', { rows: bills.map((b) => ({ label: b.label, value: fmt(b.value) + (b.date ? `  ${b.date}` : '') })) }), note && panel('NOTE', 'frame', { text: note })],
    ])];
  },
};

const pair = obj({ label: str, value: text });
const trip = {
  description: 'One card for a trip: flights or trains, where you stay, the plan per day and what to do before you go.',
  schema: obj({}, {
    title: str, rides: list(obj({ label: str, from: str, to: str }, { note: { ...str, description: 'Such as the flight number' } })), stay: list(pair), info: list(pair),
    plan: list(obj({ label: str }, { date: str, state: oneOf('done', 'now', 'next'), note: str })), tasks: list(obj({ label: str }, { done: bool, note: str })),
  }),
  compose: ({ rides, stay, info, plan, tasks }, c) => {
    if (!rides && !stay && !info && !plan && !tasks) fail('trip needs rides, stay, info, plan or tasks');
    return [place([
      [rides && panel('ON THE WAY', 'spec', { rows: rides.map((r) => ({ label: r.label, value: `${r.from} ${c.g.arrow} ${r.to}`, ...(r.note ? { note: r.note } : {}) })) })],
      [stay && panel('STAY', 'spec', { rows: stay }), info && panel('GOOD TO KNOW', 'spec', { rows: info })],
      [plan && panel('PLAN', 'timeline', { events: plan }), tasks && panel(`BEFORE YOU GO, ${tasks.filter((t) => !t.done).length} LEFT`, 'check', { items: tasks })],
    ])];
  },
};

export const blocks = {
  agents, overnight, 'pull-request': pullRequest, status, crawl, benchmark, stock, today, trip, budget, release, machine,
};
