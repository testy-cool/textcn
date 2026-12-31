import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MODES, render, renderDocument, renderMessages, resolve, width } from '../src/index.js';

const bin = fileURLToPath(new URL('../bin/textcn.js', import.meta.url));
const run = (args, input) => spawnSync(process.execPath, [bin, ...args], { input: input === undefined ? '' : JSON.stringify(input), encoding: 'utf8' });
const rank = { items: [{ label: '/docs', value: 12400 }, { label: '/install', value: 4100 }] };

test('render reads JSON from stdin', () => {
  const r = run(['render'], { component: 'graph-rank', props: rank });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, `${render('rank', rank)}\n`);
  assert.equal(run(['render', '--component', 'rank'], rank).stdout, r.stdout);
});

test('list, schema and example work together', () => {
  const names = run(['list']).stdout.trim().split('\n');
  assert.equal(names.length, 57);
  for (const n of ['tree', 'frame', 'GraphGantt']) {
    assert.equal(JSON.parse(run(['schema', n]).stdout).title, resolve(n));
    assert.equal(run(['render'], JSON.parse(run(['example', n]).stdout)).status, 0);
  }
});

test('flags override options in the JSON', () => {
  const doc = { options: { mode: 'terminal', width: 60 }, blocks: [{ component: 'rank', props: rank }] };
  assert.ok(!run(['render'], doc).stdout.includes('```'));
  const r = run(['render', '--mode', 'discord', '--width', '20', '--ascii', '--json'], doc);
  const { messages } = JSON.parse(r.stdout);
  assert.equal(messages.length, 1);
  assert.match(messages[0], /^```\n[\x20-\x7e\n]+\n```$/);
  assert.ok(messages[0].split('\n').every((l) => width(l) <= 20));
});

test('bad input exits with 2 and names the field', () => {
  const bad = [
    [{ component: 'rank', props: { items: [{ label: 'a', value: 'x' }] } }, /rank\.items\[0\]\.value must be a number/],
    [{ component: 'rank', props: { items: [{ label: 'a', value: 1, colour: 'red' }] } }, /colour is not a known field/],
    [{ component: 'pie', props: {} }, /Unknown component "pie"/],
    [{ component: 'constructor', props: {} }, /Unknown component/],
    [{ component: 'rank', items: [] }, /needs component and props/],
    [{ component: 'table', props: { headers: ['a', 'b'], rows: [['1']] } }, /rows\[0\] has 1 value\(s\), expected 2/],
    [{ component: 'uptime', props: { days: 'ok*3 meh' } }, /"meh"/],
    [{ component: 'timer', props: { at: '2026-02-30' } }, /ISO date/],
    [{ component: 'timer', props: { at: '2026-02-20T10:00' } }, /ISO date/],
    [{ component: 'annotate', props: { code: 'x // (2)', notes: ['one'] } }, /marker \(2\)/],
    [{ component: 'board', props: { columns: [{ title: 'a', items: [{ label: 'x', state: 'soon' }] }] } }, /state must be one of/],
    [{ blocks: [{ component: 'meter', props: { value: 2 } }] }, /blocks\[0\]: meter\.value must be at most 1/],
    [{ component: 'rank', props: rank, options: { width: 5 } }, /width must be/],
    [null, /Input must be/],
  ];
  for (const [input, message] of bad) {
    const r = run(['render'], input);
    assert.equal(r.status, 2, JSON.stringify(input) + r.stderr);
    assert.match(r.stderr, message);
    assert.equal(r.stdout, '');
  }
  assert.equal(spawnSync(process.execPath, [bin, 'render'], { input: '{', encoding: 'utf8' }).status, 2);
  assert.equal(run(['render', '--nope']).status, 2);
  assert.equal(run(['render', '/no/such/file']).status, 2);
});

test('data cannot close the fence', () => {
  for (const mode of ['whatsapp', 'discord']) {
    assert.equal(render('callout', { body: 'echo ``` and ````' }, { mode }).split('```').length, 3, mode);
    assert.throws(() => render('terminal', { lines: ['echo ```'] }, { mode }), /three backticks .* does not change code/);
  }
  const props = { lines: ['echo ```', 'a\\b `c`'] };
  assert.ok(render('terminal', props, { mode: 'telegram' }).includes('echo \\`\\`\\`\na\\\\b \\`c\\`'));
});

test('long output splits into fenced messages within the limit', () => {
  const props = { items: Array.from({ length: 300 }, (_, i) => ({ question: `Question ${i}?`, answer: 'yes `code` '.repeat(4) })) };
  for (const mode of ['whatsapp', 'telegram', 'discord']) {
    const messages = renderMessages('faq', props, { mode });
    for (const m of messages) {
      assert.ok(m.length <= MODES[mode].limit);
      assert.ok(m.startsWith('```\n') && m.endsWith('\n```'));
    }
    const all = messages.join('\n');
    for (let i = 0; i < 300; i++) assert.ok(all.includes(`Question ${i}?`));
  }
  assert.equal(renderDocument([{ component: 'rank', props: rank }, { component: 'rank', props: rank }]).length, 2);
});
