// One test per problem found in the third review. The Hermes one is in plugin.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODES, PRESETS, graphemes, render, renderLines as lines, renderRecipe, width } from '../src/index.js';
import { wrap } from '../src/text.js';
import { fixtures } from './helpers.js';

const months = [{ month: '2026-10', days: [1, 5] }];
const value = { url: `https://example.com/${'long/'.repeat(30)}`, md: '```py\nx = 1\n```', odd: '\u0085\u2028\ud800' };

test('a payload given as JSON text parses to the same value', () => {
  for (const response of [JSON.stringify(value), JSON.stringify(value, null, '\t'), '{\r\n"id":123456789012345678}']) {
    const props = { method: 'GET', path: '/', request: response, response };
    for (const mode of ['whatsapp', 'discord', 'terminal']) for (const w of [12, 28]) {
      const out = render('endpoint', props, { mode, width: w }).replace(/^```\n|\n```$/g, '');
      assert.ok(!out.includes('\u200b'));
      assert.deepEqual(JSON.parse(out.split('Response\n')[1]), JSON.parse(response));
    }
  }
});

test('code with three backticks is printed unchanged or refused', () => {
  const code = 'def f():\n    return "```py\\nx\\n```"  # (1)';
  for (const [slug, props] of [['annotate', { code, notes: ['n'] }], ['terminal', { lines: [code] }], ['endpoint', { method: 'GET', path: '/', response: code }],
    ['frame', { child: { component: 'terminal', props: { lines: [code] } } }]]) {
    for (const mode of ['whatsapp', 'discord']) assert.throws(() => render(slug, props, { mode }), /three backticks/, slug);
    assert.ok(render(slug, props, { mode: 'terminal' }).includes(code), slug);
    assert.ok(render(slug, props, { mode: 'telegram' }).replace(/\\([\\`])/g, '$1').includes(code), slug);
  }
});

test('no border is copied with code in a frame', () => {
  const endpoint = { component: 'endpoint', props: { method: 'GET', path: '/', response: { a: 1 } } };
  for (const child of [endpoint, { component: 'frame', props: { frame: 'box', child: endpoint } }]) for (const w of [16, 28, 72]) {
    const out = lines('frame', { frame: 'box', child }, { width: w });
    assert.doesNotMatch(out.join(''), /[│┌└]/);
    assert.deepEqual(JSON.parse(out.slice(out.indexOf('Response') + 1).filter((l) => !/^─+$/.test(l)).join('')), { a: 1 });
  }
  assert.ok(lines('frame', fixtures.frame, { width: 28 }).some((l) => l.startsWith('┌')));
});

test('a long number is never cut', () => {
  const id = 123456789012345678n;
  const shown = [['spec', { rows: [{ label: 'ID', value: id }] }, String(id)], ['spec', { rows: [{ label: 'ID', value: `id=${id}` }] }, String(id)],
    ['table', { headers: ['Name', 'ID'], rows: [['a', id]] }, String(id)], ['stat', { items: [{ label: 'x', value: id }] }, '123,456,789,012,345,678'],
    ['rank', { items: [{ label: 'a', value: id, display: '123q' }] }, '(123,456,789,012,345,678)'], ['slope', { items: [{ label: 'a', from: id, to: 0 }] }, '-123,456,789,012,345,678']];
  for (const [slug, props, text] of shown) for (const w of [12, 16, 28]) for (const options of [{}, ...Object.keys(PRESETS).map((preset) => ({ preset }))]) {
    assert.ok(lines(slug, props, { width: w, ...options }).some((l) => l.includes(text)), `${slug} ${w} ${options.preset}`);
  }
  const boxed = lines('frame', { frame: 'box', child: { component: 'spec', props: shown[0][1] } }, { width: 16 });
  assert.ok(boxed.includes(String(id)));
  // Digits inside an emoji still belong to the emoji.
  const keys = '1️⃣2️⃣3️⃣'.repeat(5);
  assert.deepEqual(wrap(keys, 7).flatMap(graphemes), graphemes(keys));
  assert.ok(wrap(keys, 7).every((l) => width(l) <= 7));
});

test('the workout recipe shows today in every preset', () => {
  for (const preset of Object.keys(PRESETS)) {
    assert.match(renderRecipe('workout-tracker', { months, today: '2026-10-18' }, { preset })[0], /18  today|today: 18/, preset);
  }
});

test('progress past its target without a unit is named once', () => {
  for (const preset of Object.keys(PRESETS)) for (const w of [12, 28]) {
    const out = renderRecipe('workout-tracker', { months, progress: { value: 11, target: 10 } }, { preset, width: w })[0].replace(/\s+/g, ' ');
    assert.equal(out.match(/P[rw]ogw?r?ess|How far along/g).length, 1, `${preset} ${w}\n${out}`);
    assert.match(out, /11 (\/|of) 10/);
  }
});

test('the minimal preset draws no bars', () => {
  for (const slug of ['bars', 'gantt', 'rank', 'funnel', 'bullet', 'score', 'waterfall', 'stack', 'meter']) for (const w of [12, 28, 72]) {
    assert.doesNotMatch(lines(slug, fixtures[slug], { preset: 'minimal', width: w }).join(''), /[■█▁-▇░●◐]/, slug);
  }
});

test('the accessible preset lists the readings of spark and kpi in order', () => {
  for (const slug of ['spark', 'kpi']) {
    const data = fixtures[slug].data;
    for (const w of [12, 28]) assert.ok(lines(slug, fixtures[slug], { preset: 'accessible', width: w }).join(' ').replace(/\s+/g, ' ')
      .includes(`From first to last: ${data.join(', ')} `), slug);
  }
});

test('width null is refused', () => {
  for (const mode of Object.keys(MODES)) assert.throws(() => render('meter', { value: 1 }, { mode, width: null }), /width must be/);
});
