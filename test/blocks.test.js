// Panels, and the blocks made of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODES, PRESETS, THEMES, recipes, renderLines as lines, renderRecipe, width } from '../src/index.js';
import { dataStrings, squash } from './helpers.js';

const example = (name) => JSON.parse(readFileSync(new URL(`../examples/recipes/${name}.json`, import.meta.url), 'utf8')).props;
const looks = [...Object.keys(THEMES).map((theme) => ({ theme })), { charset: 'ascii' }, ...Object.keys(PRESETS).map((preset) => ({ preset }))];
const draw = (name, props, options) => renderRecipe(name, props, { mode: 'terminal', ...options })[0].split('\n');
// Drawn or translated instead of printed: states, day codes and branch merges.
const without = (props) => JSON.parse(JSON.stringify(props, (k, v) => (['state', 'days', 'merge', 'version', 'mark'].includes(k) ? undefined : v)));

for (const name of Object.keys(recipes)) {
  test(`${name}: fits every width and look, and loses no text`, () => {
    const props = example(name);
    for (const look of looks) for (const w of [12, 20, 28, 40, 60, 72, 110]) {
      const out = draw(name, props, { ...look, width: w });
      for (const l of out) assert.ok(width(l) <= w, `${JSON.stringify(look)} ${w}: "${l}"`);
      const all = squash(out.join(''));
      if (w >= 20 && w < 60 && name !== 'workout-tracker') for (const s of dataStrings(without(props))) assert.ok(all.includes(squash(s)), `${JSON.stringify(look)} ${w} lost "${s}"\n${out.join('\n')}`);
    }
  });
}

test('boxes are closed and as wide as the message, also around emoji and Chinese', () => {
  const rows = [[{ title: 'A', list: ['東京都の会議室、予約は満席です。', '👩‍👩‍👧‍👦 family'] }, { title: '🎉 party', span: 2, component: 'spec', props: { rows: [{ label: 'x', value: 'é🙂' }] } }],
    [{ title: 'a title that is far too long for the border of its own small box', list: ['b'] }, { list: ['no title'] }]];
  for (const w of [60, 61, 72, 101]) for (const look of looks.filter((l) => l.preset !== 'accessible')) {
    const out = lines('panels', { rows }, { width: w, ...look });
    for (const l of out) assert.equal(width(l), w, `${w} ${JSON.stringify(look)}: "${l}"`);
    const [top, end] = look.charset ? [/^\+-/, /-\+$/] : [/^╭─/, /─╮$/];
    assert.match(out[0], top);
    assert.match(out[0], end);
  }
});

test('panels stack on a phone, and when a box would cut code or a long number', () => {
  const rows = [[{ title: 'ONE', list: ['a'] }, { title: 'TWO', list: ['b'] }]];
  assert.deepEqual(lines('panels', { rows }, { width: 20 }), ['ONE ────────────────', '• a', '', 'TWO ────────────────', '• b']);
  const code = [[{ title: 'CODE', component: 'annotate', props: { code: 'x = 1  # (1)', notes: ['one'] } }]];
  const id = [[{ title: 'ID', component: 'spec', props: { rows: [{ label: 'x', value: '9'.repeat(70) }] } }]];
  for (const alone of [code, id]) assert.doesNotMatch(lines('panels', { rows: alone }, { width: 72 }).join('\n'), /[╭│]/);
  assert.throws(() => lines('panels', { rows: [[{ title: 'x' }]] }), /panels\.rows\[0\]\[0\] needs either component and props, or list/);
  assert.throws(() => lines('panels', { rows: [[{ component: 'rank', props: { items: 1 } }]] }), /rank\.items must be an array/);
});

test('blocks work out their own numbers', () => {
  assert.match(draw('status', example('status')).join('\n'), /Slow: Search[^]*API .* 90% up/);
  assert.match(draw('status', { services: [{ label: 'Web', days: 'ok*3' }, { label: 'API', days: 'ok down' }] }).join('\n'), /^Down: API/);
  assert.match(draw('status', { services: [{ label: 'Web', days: 'ok*3' }] }).join('\n'), /^Web is up/);
  assert.match(draw('pull-request', example('pull-request')).join('\n'), /CHECKS, 1 FAILED .* FILES {2}\+191 -15/);
  assert.match(draw('machine', example('machine')).join('\n'), /60\.6%[^]*12\.6 GB free/);
  assert.match(draw('stock', example('stock')).join('\n'), /\+5 \(\+4\.4%\)/);
  assert.match(draw('today', example('today')).join('\n'), /TO DO, 2 LEFT/);
  assert.match(draw('agents', example('agents')).join('\n'), /╔═ NEEDS YOU \(1\) ═+╗[^]*║ ▸ Sign out old sessions\? {2}yes \/ no +║\n╚═+╝/);
  assert.equal(draw('agents', example('agents')).filter((l) => l.includes('Sign out')).length, 1);
  assert.match(draw('overnight', example('overnight')).join('\n'), /Search {4}■{11}·{21} done[^]*COST, \$13 IN ALL/);
  assert.match(draw('crawl', example('crawl')).join('\n'), /45,690 of 50,000[^]*Timeout +■·+ +510/);
  assert.match(draw('budget', example('budget')).join('\n'), /Eating out {2}140 EUR too much[^]*1,550 EUR/);
  assert.throws(() => draw('overnight', { from: '23:00', to: '07:00', runs: [{ label: 'a', start: '06:00', end: '08:00', state: 'done' }] }), /runs\[0\] must lie between 23:00 and 07:00/);
  assert.throws(() => draw('benchmark', { total: 5, tools: [{ label: 'a', passed: 6 }] }), /tools\[0\]\.passed is above the total of 5/);
  assert.throws(() => draw('machine', { cpu: [1], memory: { used: 9, total: 8 } }), /used is above the total/);
});

test('blocks need only their main data', () => {
  const small = {
    agents: { agents: [{ name: 'a', task: 'b', state: 'idle' }] }, 'pull-request': { title: 't', number: 1, branch: 'b' }, status: { services: [{ label: 's', days: 'none' }] },
    benchmark: { total: 1, tools: [{ label: 'a', passed: 0 }] }, stock: { title: 'S', candles: [{ open: 1, high: 1, low: 1, close: 1 }] }, today: { note: 'rest' },
    overnight: { from: '22:00', to: '6:00', runs: [{ label: 'a', start: '23:59', end: '0:01', state: 'done' }] }, crawl: { ok: 1, failed: [{ label: 'x', value: 0 }] },
    budget: { income: 0, categories: [{ label: 'a', spent: 1, cap: 0 }] }, trip: { stay: [{ label: 'a', value: 1 }] }, release: { version: 2 }, machine: { cpu: [0], memory: { used: 0, total: 1 } },
  };
  for (const [name, props] of Object.entries(small)) for (const mode of Object.keys(MODES)) assert.ok(renderRecipe(name, props, { mode })[0].length > 3, name);
});
