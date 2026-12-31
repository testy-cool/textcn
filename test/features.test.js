// Calendar markers, the workout recipe, presets and combined messages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MODES, PRESETS, renderDocument, renderLines as lines, renderRecipe, schema, width } from '../src/index.js';

const workout = JSON.parse(readFileSync(new URL('../examples/recipes/workout-tracker.json', import.meta.url), 'utf8')).props;
const flat = (out) => [out].flat().join(' ').replace(/\s+/g, ' ');
const calendar = (props, options) => lines('calendar', { year: 2026, month: 10, ...props }, options);
const marks = [{ day: 3, label: 'push' }, { day: 9, label: 'legs' }, { day: 21, label: 'push' }];

test('compact calendars list only what the grid cannot show', () => {
  const after = (props, options) => { const out = calendar({ compact: true, ...props }, options); return out.includes('') ? out.slice(out.indexOf('') + 1) : []; };
  const bare = marks.map(({ day }) => ({ day }));
  for (const w of [12, 24, 28]) {
    assert.deepEqual(after({ marks: bare }, { width: w }), []);
    assert.deepEqual(after({ marks: bare.map((m) => ({ ...m, label: 'run' })) }, { width: w }), ['*  run']);
    assert.equal(flat(after({ marks }, { width: w })), '3, 21 push 9 legs');
    assert.equal(flat(after({ marks: [{ day: 4 }, { day: 5, accent: true }], today: 6 }, { width: w })), '6 today 5 ◂');
  }
  assert.match(flat(calendar({ marks: bare })), /3 marked 9 marked 21 marked/);
});

test('calendar markers, and stars where they do not fit', () => {
  const grid = (marker, options) => calendar({ marks, marker, compact: true }, options).join('\n');
  assert.match(grid('star'), / 3\*.*\n.* 9\*.*\n.*\n.*21\*/);
  assert.match(grid('bracket'), /\[ 3\].*\n.*\[ 9\].*\n.*\n.*\[21\]/);
  assert.match(grid('circled'), / ③ .*\n.* ⑨ .*\n.*\n.*㉑/);
  for (const marker of ['bracket', 'circled']) for (const w of [12, 20, 21, 27]) assert.equal(grid(marker, { width: w }), grid('star', { width: w }));
  assert.equal(grid('circled', { charset: 'ascii' }), grid('star', { charset: 'ascii' }));
  const all = Array.from({ length: 31 }, (_, i) => ({ day: i + 1 }));
  const circles = calendar({ marks: all, marker: 'circled', compact: true });
  assert.ok(circles.every((l) => width(l) <= 28));
  assert.deepEqual(Array.from(circles.join('').matchAll(/[①-⑳㉑-㉟]/gu), ([c]) => Number(c.normalize('NFKC'))), all.map((m) => m.day));
  // A marked day stays marked when it is today, and brackets then mean one thing only.
  assert.match(calendar({ marks, today: 9 }).join('\n'), / 9\*/);
  assert.doesNotMatch(calendar({ marks, today: 10, marker: 'bracket' }).join('\n'), /\[10\]/);
});

test('the workout recipe draws every section in one message', () => {
  for (const options of [{}, ...Object.keys(PRESETS).map((preset) => ({ preset }))]) {
    const messages = renderRecipe('workout-tracker', workout, options);
    assert.equal(messages.length, 1);
    const text = flat(messages);
    for (const part of ['95%', '142.5 of 150 kg deadlift', 'September 2026', 'October 2026', 'November 2026', 'December 2026',
      '41,250', '48,312.5', '45,980', '38,407.5', '100 kg squat', '150 kg deadlift']) assert.ok(text.includes(part), `${options.preset}: ${part}`);
    assert.match(text, /\b69 [a-z]+ (re|we)po(r|w)ted/);
    assert.match(text, /\b65 (distinct|different)/);
  }
});

test('the calendars mark exactly the days given', () => {
  const out = renderRecipe('workout-tracker', workout)[0].split('\n');
  for (const [name, { days }] of ['September', 'October', 'November', 'December'].map((n, i) => [`${n} 2026`, workout.months[i]])) {
    const from = out.indexOf(name);
    const grid = out.slice(from, out.indexOf('', from)).join('\n');
    assert.deepEqual(Array.from(grid.matchAll(/(\d+)\*/g), (m) => Number(m[1])), days, name);
  }
});

test('sessions and days that differ are flagged, kept and not called wrong', () => {
  const at = (sessions, options) => flat(renderRecipe('workout-tracker', { months: workout.months, sessions }, options));
  assert.match(at(69), /69 sessions reported 65 distinct workout days counted from dates These differ by 4\. This need not be an error\./);
  assert.match(at(60), /60 sessions reported 65 distinct .* differ by 5\./);
  assert.doesNotMatch(at(65), /differ/);
  assert.doesNotMatch(flat(renderRecipe('workout-tracker', { months: workout.months })), /differ|sessions/);
  const twice = [{ month: '2026-10', days: [1, 1, 2] }];
  assert.match(flat(renderRecipe('workout-tracker', { months: twice, sessions: 3 })), /3 sessions reported 2 distinct .* differ by 1/);
});

test('the recipe says what is missing and refuses impossible input', () => {
  const run = (props) => flat(renderRecipe('workout-tracker', props));
  assert.match(run({ months: [{ month: '2026-11', days: [], volume: 5 }, { month: '2026-10', days: [1] }] }), /October 2026 .*November 2026 .*Nov .*5 No volume given for October 2026/);
  assert.match(run({ months: [{ month: '2025-12', days: [1], volume: 1 }, { month: '2026-01', days: [1], volume: 2 }] }), /Dec 2025 .*Jan 2026/);
  assert.match(run({ months: [{ month: '2026-10', days: [1] }], progress: { value: 11, target: 10, unit: 'runs' } }), /11 \/ 10/);
  for (const [months, message] of [[[{ month: '2026-13', days: [1] }], /must look like/], [[{ month: '2026-02', days: [29] }], /days\[0\] must be a day from 1 to 28/],
    [[{ month: '2026-02', days: [] }, { month: '2026-02', days: [] }], /repeats 2026-02/]]) {
    assert.throws(() => run({ months }), message);
  }
  assert.throws(() => run({ months: workout.months, sessions: 1.5 }), /whole number/);
  assert.throws(() => run({ months: workout.months, progress: { value: 1, target: 0 } }), /target must be above 0/);
  assert.throws(() => renderRecipe('nope', {}), /Unknown recipe/);
});

test('the recipe fits narrow messages, every mode and ASCII', () => {
  for (const preset of [undefined, ...Object.keys(PRESETS)]) for (const mode of Object.keys(MODES)) for (const w of [12, 16, 20, 24, 28]) for (const charset of ['unicode', 'ascii']) {
    const options = { mode, width: w, charset, ...(preset ? { preset } : {}) };
    for (const m of renderRecipe('workout-tracker', { ...workout, marker: 'circled' }, options)) {
      assert.ok(m.length <= MODES[mode].limit);
      assert.ok(mode === 'telegram' || m.split('\n').every((l) => width(l) <= w), `${preset} ${mode} ${w}\n${m}`);
      if (charset === 'ascii') assert.match(m, /^[\x0a\x20-\x7e]*$/);
    }
  }
});

test('presets differ in the way they say', () => {
  const rank = { items: [{ label: 'a', value: 1234.5 }, { label: 'b', value: 7 }] };
  const draw = (slug, props, preset, extra) => lines(slug, props, { preset, ...extra }).join('\n');
  assert.doesNotMatch(draw('rank', rank, 'minimal'), /█/);
  assert.match(draw('rank', rank, 'uwu'), /💗/u);
  assert.match(draw('rank', { ...rank, title: 'T' }, 'dashboard'), /^T\n─\n/);
  assert.ok(!lines('steps', { title: 'T', items: [{ label: 'a' }, { label: 'b' }] }, { preset: 'dense' }).includes(''));
  assert.match(draw('check', { items: [{ label: 'a', done: true }, { label: 'b' }] }, 'accessible'), /^Done: a\nTo do: b$/);
  assert.equal(draw('plot', { data: [3, 1, 2], labels: ['x', 'y', 'z'] }, 'accessible', { width: 40 }), 'x  3\ny  1\nz  2\n\nLowest 1, highest 3, latest 2');
  assert.match(draw('spark', { data: [3, 1, 2] }, 'uwu'), /\nSmol 1, big 3, now 2$/);
  assert.match(draw('spark', { data: [3, 1, 2] }, 'uwu', { plain: true, width: 40 }), /\nLowest 1, highest 3, latest 2$/);
  for (const preset of Object.keys(PRESETS)) assert.match(draw('rank', rank, preset), /1,234\.5/);
  assert.throws(() => draw('rank', rank, 'loud'), /Unknown preset/);
  assert.throws(() => lines('rank', rank, { preset: 'uwu', theme: 'light' }), /preset already sets the theme/);
});

test('the accessible preset uses no drawing characters or keys to learn', () => {
  const text = renderRecipe('workout-tracker', workout, { preset: 'accessible' })[0];
  assert.match(text, /^[\x0a\x20-\x7e]*$/);
  assert.doesNotMatch(text, /[*#|]/);
  assert.match(flat(text), /October 2026 18 days: 1, 2, 3, 4, 8/);
});

test('no preset repeats a section title or the meaning of the marker', () => {
  for (const preset of Object.keys(PRESETS)) {
    const text = renderRecipe('workout-tracker', workout, { preset, width: 60 })[0].split('\n');
    const prose = text.filter((l) => /[a-z]{4}/.test(l));
    assert.equal(new Set(prose).size, prose.length, `${preset} repeats a line`);
  }
});

test('blocks can be combined into one message', () => {
  const blocks = [{ component: 'callout', props: { body: 'one' } }, { recipe: 'workout-tracker', props: workout }];
  assert.equal(renderDocument({ blocks, combine: true }).length, 1);
  assert.equal(renderDocument({ blocks }).length, 2);
  assert.throws(() => renderDocument({ blocks: [{ ...blocks[0], options: { width: 20 } }], combine: true }), /share one set of options/);
  assert.throws(() => renderDocument({ blocks: [{ component: 'rank', recipe: 'x', props: {} }] }), /both component and recipe/);
  assert.throws(() => renderDocument({ blocks, combined: true }), /Unknown field "combined"/);
});

test('the command line knows recipes and presets', () => {
  const bin = fileURLToPath(new URL('../bin/textcn.js', import.meta.url));
  const run = (args, input = '') => spawnSync(process.execPath, [bin, ...args], { input, encoding: 'utf8' });
  assert.equal(run(['recipes']).stdout, 'workout-tracker\ndecide\nagents\novernight\npull-request\nstatus\ncrawl\nbenchmark\nstock\ntoday\ntrip\nbudget\nrelease\nmachine\n');
  assert.equal(JSON.parse(run(['schema', 'workout-tracker']).stdout).title, schema('workout-tracker').title);
  const example = run(['example', 'workout-tracker']).stdout;
  assert.equal(run(['render', '--preset', 'dense', '--plain'], example).stdout, `${renderRecipe('workout-tracker', workout, { preset: 'dense', plain: true })[0]}\n`);
  assert.equal(run(['render', '--recipe', 'workout-tracker'], JSON.stringify(workout)).stdout, run(['render'], example).stdout);
  assert.equal(run(['render', '--preset', 'x'], example).status, 2);
});

const decision = JSON.parse(readFileSync(new URL('../examples/recipes/decide.json', import.meta.url), 'utf8')).props;

test('decide lines up its columns and ends every heading at the same column', () => {
  const out = renderRecipe('decide', decision, { mode: 'terminal' })[0].split('\n');
  const headings = out.filter((l) => l.includes('──'));
  assert.deepEqual(headings.map((l) => l.split(' ─')[0]), ['● KEEP', '◐ FIX', '✕ DROP']);
  assert.equal(new Set(headings.map(width)).size, 1);
  assert.ok(out.includes('   1  Search page     used every day'));
  assert.ok(out.includes('  10  Beta API        no users'));
  assert.equal(out.at(-1), '▸ Drop 4 and 10?  yes / no');
});

test('decide keeps every item in every width, mode and preset', () => {
  const words = decision.groups.flatMap((g) => [g.title, ...g.items.flatMap((i) => [i.label, i.note])]).concat('Drop 4 and 10?');
  const looks = [{}, { charset: 'ascii' }, ...Object.keys(PRESETS).map((preset) => ({ preset }))];
  for (const look of looks) for (const mode of Object.keys(MODES)) for (const w of [12, 20, 28, 40, 72]) {
    const out = renderRecipe('decide', decision, { ...look, mode, width: w })[0];
    for (const word of words) assert.ok(flat(out).includes(word) || w === 12, `${JSON.stringify(look)} ${mode} ${w}: ${word}`);
    for (const l of out.split('\n')) assert.ok(width(l) <= w, `${w}: ${l}`);
  }
  for (const look of [{ charset: 'ascii' }, { preset: 'accessible' }]) assert.match(renderRecipe('decide', decision, look)[0], /^[\x00-\x7f]*$/);
});

test('decide needs only titles and labels', () => {
  const groups = [{ title: 'Keep', items: [{ label: 'Search' }] }];
  assert.equal(renderRecipe('decide', { groups }, { mode: 'terminal', width: 40 })[0], `Keep ${'─'.repeat(19)}\n  Search`);
  assert.throws(() => renderRecipe('decide', { groups: [] }), /groups/);
});
