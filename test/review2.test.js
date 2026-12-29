// One test per problem found in the second review.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { THEMES, render, renderLines as lines, width } from '../src/index.js';
import { fixtures } from './helpers.js';

const flat = (out) => out.join(' ').replace(/\s+/g, ' ');

test('plot keeps its labels when it also lists values', () => {
  const props = { data: Array.from({ length: 12 }, (_, i) => i + 20), labels: ['Q1', 'Q2', 'Q3', 'Q4'], values: true };
  for (const options of [{}, { width: 12 }, { mode: 'terminal' }, { charset: 'ascii' }]) {
    const out = flat(lines('plot', props, options));
    for (const l of props.labels) assert.equal(out.split(l).length, 2, `${l} in ${out}`);
    assert.match(out, /12 31/);
  }
});

test('slope names a period given for one side only', () => {
  const items = [{ label: 'a', from: 1, to: 2 }];
  assert.equal(lines('slope', { items, toLabel: 'December' })[0], 'To: December');
  assert.equal(lines('slope', { items, fromLabel: 2025 })[0], 'From: 2025');
  assert.equal(lines('slope', { items, fromLabel: 2025, toLabel: 2026 })[0], '2025 → 2026, change');
});

test('every heat level matches the band its key gives', () => {
  const heat = THEMES.quiet.heat;
  const sets = [[0.27, 0.36], [0.1, 0.2, 0.3], [0.7, 2.1, 2.8], [1, 2, 3], [5, 7, 13], [0.5, 1, 2, 4], [12345678901.23, 9259259175.92]];
  for (let i = 1; i < 200; i++) sets.push([i / 100, (i * 3) / 100, (i * 4) / 100, i / 50]);
  for (const values of sets) {
    const out = lines('heatmap', { columns: values.map((_, i) => `c${i}`), rows: [{ label: 'r', values }] }, { width: 200 });
    const marks = out[1].split(/\s+/).slice(1);
    const key = [...out.slice(2).join(' ').matchAll(/(\S) (?:up to )?([\d,.]+)(?:-([\d,.]+))?/g)]
      .map(([, g, a, b]) => [g, Number((b ?? a).replaceAll(',', ''))]);
    values.forEach((v, i) => assert.equal(marks[i], key.find(([, top]) => v <= top)?.[0], `${v} in ${values}: ${out.at(-1)}`));
    assert.ok(marks.every((m) => heat.includes(m)));
  }
});

test('calendar gives the weekday of every date at every width', () => {
  for (let w = 12; w <= 20; w++) for (const weekStartsOn of [0, 1]) {
    const out = lines('calendar', { year: 2026, month: 3, weekStartsOn, today: 16, marks: [{ day: 12, label: 'launch' }] }, { width: w });
    assert.ok(out.every((l) => width(l) <= w));
    const days = new Map();
    let name = '';
    for (const l of out.slice(2, out.indexOf('', 2))) {
      name = l.slice(0, 2).trim() || name;
      for (const d of l.slice(2).match(/\d+/g)) days.set(Number(d), name);
    }
    for (let d = 1; d <= 31; d++) {
      assert.equal(days.get(d), ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][new Date(Date.UTC(2026, 2, d)).getUTCDay()], `${d} at ${w}`);
    }
    assert.match(out.join('\n'), /12\*/);
    assert.match(flat(out), /16 today 12 launch/);
  }
});

test('a partly done gantt task never looks finished or untouched', () => {
  for (const theme of Object.keys(THEMES)) for (const w of [12, 28, 72]) {
    const g = THEMES[theme];
    for (const [start, end] of [[0.97, 1], [0, 0.01], [0.5, 0.5], [0.2, 0.8]]) {
      const bar = (complete) => lines('gantt', { items: [{ label: 'a', start, end, complete }] }, { width: w, theme })
        .find((l) => l.includes(g.fill) || l.includes(g.left));
      for (const c of [0.01, 0.5, 0.99]) assert.ok(bar(c).includes(g.fill) && bar(c).includes(g.left), `${theme} ${w} ${c}`);
      assert.ok(!bar(1).includes(g.left) && !bar(0).includes(g.fill));
    }
  }
});

test('timer and countdown show the seconds they count', () => {
  const now = '2026-01-01T18:00:12Z';
  assert.match(flat(lines('countdown', { to: '2026-01-01T18:00:52Z', now })), /40s Ends 2026-01-01 18:00:52 UTC As of 2026-01-01 18:00:12 UTC/);
  assert.match(flat(lines('timer', { at: '2026-01-01T17:59:52Z', now })), /20s Since 2026-01-01 17:59:52 UTC As of 2026-01-01 18:00:12 UTC/);
  assert.match(flat(lines('timer', { kind: 'clock', now })), /18:00:12 UTC/);
  // A live clock is cut to whole seconds, and a moment in the current second is not in the future.
  assert.doesNotMatch(flat(lines('timer', { kind: 'clock' })), /\.\d+ UTC/);
  for (let i = 0; i < 50; i++) assert.match(flat(lines('timer', { at: new Date().toISOString() })), /^0s /);
});

test('the now option rejects impossible dates', () => {
  const bin = fileURLToPath(new URL('../bin/textcn.js', import.meta.url));
  const run = (now) => spawnSync(process.execPath, [bin, 'render', '--now', now],
    { input: JSON.stringify({ component: 'timer', props: { kind: 'clock' } }), encoding: 'utf8' });
  for (const bad of ['2026-02-30T00:00Z', '2026-02-20T10:00', 'yesterday', '']) {
    const r = run(bad);
    assert.equal(r.status, 2, bad);
    assert.match(r.stderr, /now must be an ISO date/);
  }
  assert.match(run('2026-02-28T10:00Z').stdout, /2026-02-28 10:00 UTC/);
  const t = Date.UTC(2026, 0, 2);
  for (const now of [t, new Date(t)]) assert.deepEqual(lines('timer', { kind: 'clock' }, { now }), ['2026-01-02 00:00 UTC']);
  for (const now of [null, true, NaN, new Date(NaN)]) assert.throws(() => lines('timer', { kind: 'clock' }, { now }), /now must be/);
});

test('endpoint prints structured data unchanged and without raw control characters', () => {
  const response = { 'k\t1': 'a\tb\r\nc', esc: '\x1b[31mred\x9b0m', sep: '\u2028', lone: '\ud800', n: [1, 0.5, null, true] };
  const props = { method: 'GET', path: '/', request: [response], response };
  const parse = (out) => JSON.parse(out.slice(out.indexOf('Response') + 1).join('\n'));
  const direct = lines('endpoint', props, { width: 200 });
  assert.deepEqual(parse(direct), response);
  const framed = lines('frame', { child: { component: 'endpoint', props } }, { width: 200 });
  assert.deepEqual(framed, direct);
  assert.doesNotMatch(render('endpoint', props, { width: 200 }), /[\x00-\x09\x0b-\x1f\x7f-\x9f\u2028\u2029]/);
  // Text bodies are still made safe to print.
  assert.ok(!lines('endpoint', { ...props, response: 'x\x1b[31my' }).join('').includes('\x1b'));
});

test('the activity example describes the days it holds', () => {
  assert.equal(fixtures.activity.caption, 'First week of June');
  assert.ok(fixtures.activity.days.every((d) => d.date >= '2026-06-01' && d.date <= '2026-06-07'));
});
