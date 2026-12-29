// One test per problem found in review.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { THEMES, renderLines as lines, width } from '../src/index.js';
import { fixtures } from './helpers.js';

test('the shipped frame example renders at 12 columns, nested frames too', () => {
  const out = lines('frame', fixtures.frame, { width: 12 }).join(' ').replace(/\s+/g, ' ');
  assert.match(out, /\[x\] freeze tokens .*still open/);
  const nested = { frame: 'box', child: { component: 'frame', props: fixtures.frame } };
  for (const w of [12, 16, 19, 20, 28]) assert.ok(lines('frame', nested, { width: w }).every((l) => width(l) <= w));
  assert.ok(lines('frame', fixtures.frame, { width: 16 }).some((l) => l.startsWith('┌')));
});

test('long cells rows split into labelled column ranges', () => {
  const row = (n) => Array.from({ length: n }, (_, i) => (i % 3 ? 0 : 1));
  for (const n of [12, 13, 14, 60]) for (const theme of Object.keys(THEMES)) {
    const props = { items: [{ label: 'x', cells: [row(n), row(n - 1)] }] };
    const out = lines('cells', props, { width: 12, theme });
    assert.ok(out.every((l) => width(l) <= 12));
    const count = (g) => out.join('').split(g).length - 1;
    const on = [...row(n), ...row(n - 1)].filter(Boolean).length;
    assert.equal(count(THEMES[theme].fill), on);
    assert.equal(count(THEMES[theme].track), 2 * n - 1 - on);
  }
  const out = lines('cells', { items: [{ label: 'x', cells: [row(14)] }] }, { width: 12 });
  assert.ok(out.includes('Cells 1-12') && out.includes('Cells 13-14'), out.join('\n'));
});

test('sparse activity has no backwards or empty blocks', () => {
  const days = [{ date: '2026-01-05', count: 2 }, { date: '2026-03-30', count: 5 }];
  const text = lines('activity', { days }, { width: 12 }).join(' ').replace(/\s+/g, ' ');
  assert.doesNotMatch(text, /Mar 30, 2026 to/);
  assert.equal(text.match(/Mon/g).length, 2);
  assert.match(text, /Jan 5, 2026 Mon ▄.*Mar 30, 2026 Mon █/);
});

test('wrapped terminal lines keep every space', () => {
  for (const line of ['print("Hello     world")', 'a b  c   d    e     f      g', `x${' '.repeat(40)}y`, `${' '.repeat(9)}deep  text here`,
    '$ echo one two three four five']) {
    for (let w = 12; w <= 30; w++) {
      const out = lines('terminal', { lines: [line] }, { width: w });
      const lead = Math.min(line.match(/^ */)[0].length + (w >= 20 ? 4 : 2), Math.floor(w / 2));
      assert.equal(out.map((l, i) => (i ? l.slice(lead) : l)).join(''), line, `${w}\n${out.join('\n')}`);
      assert.ok(out.every((l) => width(l) <= w));
    }
  }
  assert.deepEqual(lines('terminal', { lines: ['print("Hello     world")'] }, { width: 12 }),
    ['print("Hello', '       world', '  ")']);
});

test('gantt ranges are exact', () => {
  const out = (start, end) => lines('gantt', { items: [{ label: 'a', start, end }] }, { width: 72 }).join(' ');
  assert.match(out('2026-03-01T12:00:10Z', '2026-03-01T12:00:50Z'), /12:00:10 UTC to 2026-03-01 12:00:50 UTC/);
  assert.match(out('2026-03-01T12:00:10.250Z', '2026-03-01T12:01Z'), /12:00:10\.250 UTC to 2026-03-01 12:01 UTC/);
  assert.match(out(0.1234, 0.1239), /12\.34% to 12\.39%/);
});

test('slope differences are exact', () => {
  const delta = (from, to) => lines('slope', { items: [{ label: 'a', from, to }] }, { width: 100 }).at(-1).split(' ').at(-1);
  assert.equal(delta(0, 12345678901.23), '+12,345,678,901.23');
  assert.equal(delta(0.1, 0.3), '+0.2');
  assert.equal(delta(0.3, 0.1), '-0.2');
  assert.equal(delta(-5, 1234.5), '+1,239.5');
  assert.equal(delta(1e15, 0.1), '-999,999,999,999,999.9');
  assert.equal(delta(1.5e-7, 0), '-0.00000015');
  assert.equal(delta(1e21, 1), '-999,999,999,999,999,999,999');
  assert.equal(delta(7, 7), '0');
});

test('check keeps each nesting level apart at every width', () => {
  const nest = (n, i = 1) => ({ label: `L${i}`, note: `n${i}`, ...(i < n ? { children: [nest(n, i + 1)] } : {}) });
  for (const w of [12, 16, 28]) {
    const out = lines('check', { items: [nest(5)] }, { width: w });
    const at = [1, 2, 3, 4, 5].map((i) => out.find((l) => l.includes(`L${i}`)).indexOf('['));
    at.slice(1).forEach((x, i) => assert.ok(x > at[i], `${w}: ${at}`));
  }
  const deep = lines('check', { items: [nest(12), { label: 'next' }] }, { width: 12 }).join('').replace(/\s/g, '');
  for (let i = 1; i <= 12; i++) assert.ok(deep.includes(`${Array(i).fill(1).join('.')}[]L${i}n${i}`), deep);
  assert.ok(deep.includes('2[]next'));
});

test('an expired countdown says what ended', () => {
  const props = { to: '2026-01-01T00:00Z', now: '2026-01-02T00:00Z', caption: 'Maintenance window' };
  assert.ok(lines('countdown', props).includes('Maintenance window: done'));
});

test('--now replaces the time in the data', () => {
  const bin = fileURLToPath(new URL('../bin/textcn.js', import.meta.url));
  const file = (n) => fileURLToPath(new URL(`../examples/components/${n}.json`, import.meta.url));
  for (const n of ['countdown', 'timer']) {
    const run = (...args) => spawnSync(process.execPath, [bin, 'render', file(n), ...args], { encoding: 'utf8' }).stdout;
    assert.match(run('--now', '2027-01-02T00:00:00Z'), /As of {2}2027-01-02 00:00 UTC/);
    assert.match(run(), /As of {2}2026-/);
  }
});

test('the spark example describes what is drawn', () => {
  assert.doesNotMatch(fixtures.spark.caption, /accent/);
  assert.doesNotMatch(readFileSync(new URL('../examples/rendered/whatsapp.md', import.meta.url), 'utf8'), /is the accent/);
});
