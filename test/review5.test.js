// Long IDs in narrow records, unknown gantt progress, and where the workout numbers come from.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRESETS, THEMES, renderLines as lines, renderRecipe, width } from '../src/index.js';
import { ASCII } from '../src/themes.js';

const ID = '123456789012';
const at12 = (slug, props, options) => lines(slug, props, { width: 12, ...options });

test('a stacked table drops its indentation when an ID needs the whole line', () => {
  assert.deepEqual(at12('table', { headers: ['Type', 'Order'], rows: [['A', ID]] }), ['Type: A', 'Order', ID]);
  // Every record of the table gets the same layout.
  assert.deepEqual(at12('table', { headers: ['Type', 'Order'], rows: [['A', ID], ['B', '7']] }),
    ['Type: A', 'Order', ID, '', 'Type: B', 'Order  7']);
  const wide = { headers: ['Type', 'Order', 'Qty'], rows: [['A', ID, 3]] };
  for (const [slug, props] of [['table', wide], ['table', { ...wide, footer: ['Sum', ID, 3] }],
    ['sheet', { headers: wide.headers, sections: [{ title: 'May', rows: wide.rows }] }],
    ['compare', { columns: ['Order', 'Qty'], rows: [{ label: 'A', values: [ID, 3] }] }]]) {
    for (const preset of [undefined, ...Object.keys(PRESETS)]) {
      const out = at12(slug, props, preset && { preset });
      assert.ok(out.includes(ID), `${slug} ${preset}\n${out.join('\n')}`);
      assert.ok(out.every((l) => width(l) <= 12), `${slug} ${preset}\n${out.join('\n')}`);
    }
  }
});

test('a spec drops the indentation of a value that needs the whole line', () => {
  assert.deepEqual(at12('spec', { rows: [{ label: 'Order', value: ID }] }), ['Order', ID]);
  assert.deepEqual(at12('spec', { rows: [{ label: 'Order', value: ID, note: 'paid by card' }, { label: 'Customer', value: 'Ann' }] }),
    ['Order', ID, 'paid by card', 'Customer', '  Ann']);
});

test('indentation stays where the values fit', () => {
  assert.deepEqual(at12('spec', { rows: [{ label: 'Order', value: '1234567890' }] }), ['Order', '  1234567890']);
  assert.deepEqual(at12('table', { headers: ['Type', 'Order'], rows: [['A', '12345678']] }), ['Type: A', '  Order', '    12345678']);
});

const task = (label, complete) => ({ label, start: 0, end: 0.5, ...(complete === undefined ? {} : { complete }) });
const looks = [...Object.keys(THEMES).map((theme) => [{ theme }, THEMES[theme]]), [{ charset: 'ascii' }, ASCII],
  ...['dashboard', 'dense', 'uwu'].map((preset) => [{ preset }, PRESETS[preset].g])];

test('a gantt task without progress looks different from one at 0%', () => {
  for (const [options, g] of looks) for (const w of [12, 28, 72]) {
    const bar = (complete) => lines('gantt', { items: [task('a', complete)] }, { ...options, width: w })
      .find((l) => [g.fill, g.left, g.planned].some((mark) => l.startsWith(mark)));
    const [unknown, zero] = [bar(undefined), bar(0)];
    assert.ok(unknown.includes(g.planned) && !unknown.includes(g.left) && !unknown.includes(g.fill), `${JSON.stringify(options)} ${w}: ${unknown}`);
    assert.ok(zero.includes(g.left) && !zero.includes(g.planned), `${JSON.stringify(options)} ${w}: ${zero}`);
    assert.equal(new Set([g.fill, g.left, g.track, g.planned]).size, 4);
  }
});

test('the gantt legend names exactly the marks that are drawn', () => {
  for (const [options, g] of looks) {
    const key = (...done) => lines('gantt', { items: done.map((d, i) => task(`t${i}`, d)) }, { width: 72, ...options }).at(-1);
    const [done, left, planned] = [`${g.fill} done`, `${g.left} left`, `${g.planned} scheduled, % unknown`];
    assert.equal(key(undefined), planned);
    assert.equal(key(0), left);
    assert.equal(key(1), done);
    assert.equal(key(0.5), `${done}  ${left}`);
    assert.equal(key(1, undefined), `${done}  ${planned}`);
    assert.equal(key(0.5, undefined), `${done}  ${left}  ${planned}`);
  }
});

test('without bars the gantt says in words that progress is unknown', () => {
  for (const preset of ['minimal', 'accessible']) {
    const out = lines('gantt', { items: [task('plan'), task('build', 0)] }, { preset }).join('\n');
    assert.match(out, /^plan +% unknown\n/);
    assert.match(out, /\nbuild +0% done\n/);
  }
});

test('every preset says that sessions are reported and days are counted from the dates', () => {
  const { months } = JSON.parse(readFileSync(new URL('../examples/recipes/workout-tracker.json', import.meta.url), 'utf8')).props;
  for (const preset of [undefined, ...Object.keys(PRESETS)]) for (const plain of [false, true]) {
    const draw = (sessions) => renderRecipe('workout-tracker', { months, sessions }, { ...(preset ? { preset } : {}), plain })
      .join(' ').replace(/\s+/g, ' ');
    const name = `${preset} plain ${plain}`;
    // The totals explain themselves also when the numbers agree and no note follows.
    for (const sessions of [69, 65]) {
      assert.match(draw(sessions), new RegExp(`\\b${sessions} sessions (reported|wepowted) 65 (distinct|different) .*?counted (from|fwom) (the )?dates`), name);
    }
    // The totals said it. The note adds only the difference.
    const note = /(These (two|differ|diffew).*?)(?=Workout days|Wowkout days|Days with)/.exec(draw(69))[1];
    assert.match(note, /\b4\b/, name);
    assert.doesNotMatch(note, /session|reported|wepowted|count|date|as given/i, name);
    assert.equal(draw(69).match(/reported|wepowted/g).length, 1, name);
    assert.equal(draw(69).match(/counted/g).length, 1, name);
    assert.doesNotMatch(draw(65), /These (two|diff)/, name);
  }
});

test('stat never splits a word that fits on a line of its own', () => {
  const stat = (items, w, options) => lines('stat', { items }, { width: w, ...options });
  assert.deepEqual(stat([{ value: 65, label: 'different days' }], 12), ['65', '  different', '  days']);
  assert.deepEqual(stat([{ value: 65, label: 'repetitions' }], 12), ['65', 'repetitions']);
  // One long word moves every label, so that the rows look alike.
  assert.deepEqual(stat([{ value: 65, label: 'different' }, { value: 7, label: 'runs' }], 12), ['65', '  different', '7', '  runs']);
  assert.deepEqual(stat([{ value: 65, label: 'distinct days' }], 12), ['65  distinct', '    days']);
  // Text that breaks between any two characters stays aligned.
  assert.deepEqual(stat([{ value: 65, label: '東京都渋谷' }], 12), ['65  東京都渋', '    谷']);
  const label = 'different days with a workout, counted repetitions';
  for (let w = 12; w <= 40; w++) for (const value of [5, 65, 12345, 1234567]) for (const preset of [undefined, ...Object.keys(PRESETS)]) {
    const words = stat([{ value, label }], w, preset && { preset }).join(' ').split(/\s+/);
    for (const word of label.split(' ')) assert.ok(words.includes(word), `${value} at ${w} ${preset}: ${words}`);
  }
});

test('the workout totals keep their words whole at 12 columns', () => {
  const props = JSON.parse(readFileSync(new URL('../examples/recipes/workout-tracker.json', import.meta.url), 'utf8')).props;
  for (const preset of Object.keys(PRESETS)) {
    const text = renderRecipe('workout-tracker', props, { preset, width: 12 })[0].replace(/\s+/g, ' ');
    assert.match(text, /65 (distinct|different) (workout |wowkout )?days/, preset);
  }
});

test('a value below its label drops the indentation when it needs the whole line', () => {
  assert.deepEqual(at12('rank', { items: [{ label: 'Visits', value: 123456789 }] }), ['Visits', '123,456,789', '■'.repeat(12)]);
  assert.deepEqual(at12('rank', { items: [{ label: 'Visits', value: 12345678 }] }), ['Visits', '  12,345,678', '■'.repeat(12)]);
  const big = 123456789;
  for (const [slug, props] of [['rank', { items: [{ label: 'Visits', value: big }, { label: 'b', value: 7 }] }],
    ['bullet', { items: [{ label: 'Visits', value: big, target: big }] }],
    ['funnel', { steps: [{ label: 'Visits', value: big }, { label: 'Orders', value: 7 }] }],
    ['score', { items: [{ label: 'Visits', value: 7, max: big }] }],
    ['waterfall', { items: [{ label: 'Visits', value: big }, { label: 'Result', value: big }] }]]) {
    for (const options of [{}, { charset: 'ascii' }, ...Object.keys(PRESETS).map((preset) => ({ preset }))]) {
      const out = at12(slug, props, options);
      assert.ok(out.some((l) => l.includes('123,456,789')), `${slug}\n${out.join('\n')}`);
      assert.ok(out.every((l) => width(l) <= 12), `${slug} ${JSON.stringify(options)}\n${out.join('\n')}`);
    }
  }
});
