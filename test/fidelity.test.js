// Data must come out as it went in: numbers, JSON payloads and code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MODES, PRESETS, parseJson, render, renderDocument, renderLines as lines } from '../src/index.js';
import { add, compare, fmt, subtract } from '../src/number.js';
import { shown } from '../src/layout.js';

const bin = fileURLToPath(new URL('../bin/textcn.js', import.meta.url));
const cli = (json, ...args) => spawnSync(process.execPath, [bin, 'render', '--mode', 'terminal', ...args], { input: json, encoding: 'utf8' });
const flat = (out) => out.join(' ').replace(/\s+/g, ' ');

test('a long ID keeps every digit in text, charts and payloads', () => {
  const id = '123456789012345678';
  const out = (component, props) => cli(`{"component":"${component}","props":${props}}`).stdout;
  assert.equal(out('spec', `{"rows":[{"label":"ID","value":${id}}]}`), `ID  ${id}\n`);
  assert.match(out('table', `{"headers":["ID"],"rows":[[${id}]]}`), new RegExp(id));
  assert.match(out('rank', `{"items":[{"label":"a","value":${id}}]}`), /123,456,789,012,345,678/);
  assert.match(out('heatmap', `{"columns":["a","b"],"rows":[{"label":"r","values":[1,${id}]}]}`), /-123,456,789,012,345,678/);
  assert.match(out('spark', `{"data":[1,${id}]}`), /high 123,456,789,012,345,678, last 123,456,789,012,345,678/);
  const endpoint = out('endpoint', `{"method":"GET","path":"/","response":{"id":${id},"price":1.50,"big":1e400,"z":-0}}`);
  assert.match(endpoint, new RegExp(`"id": ${id},\\n  "price": 1\\.50,\\n  "big": 1e400,\\n  "z": -0\\n`));
});

test('the library refuses a whole number JavaScript has already rounded', () => {
  const rounded = JSON.parse('123456789012345678');
  const spec = (value) => lines('spec', { rows: [{ label: 'ID', value }] });
  assert.throws(() => spec(rounded), /spec\.rows\[0\]\.value .*already have rounded/);
  assert.throws(() => lines('endpoint', { method: 'GET', path: '/', response: { a: [rounded] } }), /already have rounded/);
  assert.throws(() => lines('endpoint', { method: 'GET', path: '/', response: { a: NaN } }), /finite/);
  assert.throws(() => lines('endpoint', { method: 'GET', path: '/', response: { a: undefined } }), /not JSON/);
  assert.deepEqual(spec(123456789012345678n), ['ID  123456789012345678']);
  assert.deepEqual(spec(Number.MAX_SAFE_INTEGER), ['ID  9007199254740991']);
});

test('parseJson agrees with JSON.parse and reports what that would hide', () => {
  const text = JSON.stringify({ a: [1, -2.5, 'x\\"\n{', true, null, {}, []], __proto__x: { 'ключ': '🙂' }, '': 0 });
  assert.deepEqual(parseJson(text), JSON.parse(text));
  assert.equal(Object.hasOwn(parseJson('{"__proto__": 1}'), '__proto__'), true);
  assert.throws(() => parseJson('{"a": 1, "a": 2}'), /key "a" twice/);
  assert.throws(() => parseJson('['.repeat(300) + ']'.repeat(300)), /nested deeper/);
  assert.throws(() => parseJson('{'), /not valid JSON/);
  assert.equal(cli('{"component":"rank","props":{"items":[{"label":"a","value":1e999999999}]}}').status, 2);
  assert.equal(cli('{"component":"rank","props":{"items":[{"label":"a","value":1e-400}]}}').status, 2);
});

test('an endpoint payload parses unchanged at every width, mode and preset', () => {
  const response = { url: `https://example.com/${'long-segment/'.repeat(12)}?q=a%20b&next=/x y`, text: 'a  b   c\t`` ``` ````', list: [[], {}, [1]], deep: { deeper: { deepest: 'x'.repeat(90) } } };
  const props = { method: 'GET', path: '/v1/files', request: [response], response };
  for (const width of [12, 16, 28, 72]) {
    for (const options of [{}, { charset: 'ascii' }, ...Object.keys(PRESETS).map((preset) => ({ preset }))]) for (const mode of ['whatsapp', 'discord', 'terminal']) {
      const out = render('endpoint', props, { ...options, width, mode }).replace(/^```\n|\n```$/g, '');
      assert.deepEqual(JSON.parse(out.split('Response\n')[1]), response);
      assert.deepEqual(JSON.parse(out.split('Request\n')[1].split('Response\n')[0]), [response]);
    }
  }
  const framed = lines('frame', { frame: 'box', child: { component: 'endpoint', props } }, { width: 28 });
  assert.ok(framed.includes(`  "url": ${JSON.stringify(response.url)},`));
});

test('nested Python keeps its indentation and still runs at width 12', () => {
  const code = 'def f(xs):\n    out = []\n    for x in xs:\n        if x % 2:\n            out.append("odd number: " + str(x))  # (1)\n\n        else:\n            out.append("even")\n    return out\nprint(f([1, 2]))\n';
  const verbatim = code.trimEnd().split('\n');
  for (const options of [{ width: 12 }, { width: 28 }, { width: 12, preset: 'dense' }, { width: 12, preset: 'accessible' }]) {
    const out = lines('annotate', { code, notes: ['Only odd numbers'] }, options);
    assert.deepEqual(out.slice(0, verbatim.length), verbatim);
    assert.match(flat(out.slice(verbatim.length)), /\(1\) Only odd numbers/);
    assert.deepEqual(lines('terminal', { lines: [code] }, options), verbatim);
  }
  const python = spawnSync('python3', ['-'], { input: lines('annotate', { code, notes: ['x'] }, { width: 12 }).slice(0, verbatim.length).join('\n'), encoding: 'utf8' });
  if (!python.error) assert.equal(python.stdout, "['odd number: 1', 'even']\n");
});

test('a code line longer than a whole message is refused, not cut', () => {
  const props = { lines: ['x'.repeat(2100)] };
  assert.throws(() => render('terminal', props, { mode: 'discord' }), /One line of code has 2100 characters/);
  assert.ok(render('terminal', props, { mode: 'whatsapp' }).includes(props.lines[0]));
  const long = { lines: Array.from({ length: 400 }, (_, i) => (i % 3 ? `line ${i}` : '')) };
  const messages = renderDocument({ component: 'terminal', props: long, options: { mode: 'discord' } });
  assert.ok(messages.every((m) => m.length <= MODES.discord.limit));
  assert.deepEqual(messages.flatMap((m) => m.split('\n').slice(1, -1)), long.lines);
});

test('waterfall adds up exactly', () => {
  const draw = (...values) => flat(lines('waterfall', { items: values.map((value, i) => ({ label: `s${i}`, value })) }, { width: 80 }));
  const out = draw(12345678901.23, -0.01, 12345678901.22);
  assert.match(out, /-0\.01 .*12,345,678,901\.22$/);
  assert.doesNotMatch(out, /differs/);
  assert.doesNotMatch(draw(0.1, 0.2, 0.3), /differs/);
  assert.match(draw(12345678901.23, -0.01, 12345678901.23), /add up to 12,345,678,901\.22, result differs by \+0\.01$/);
});

test('a shortened label keeps the exact number beside it', () => {
  for (const width of [12, 28, 72]) for (const options of [{}, ...Object.keys(PRESETS).map((preset) => ({ preset }))]) {
    const item = { label: 'a', value: 12437, display: '12.4k' };
    for (const [slug, props] of [['rank', { items: [item] }], ['funnel', { steps: [item, { ...item, label: 'b' }] }],
      ['waterfall', { items: [item, { label: 'c', value: 12437 }] }]]) {
      assert.match(flat(lines(slug, props, { width, ...options })), /12\.4k \(12,437\)/, `${slug} ${width}`);
    }
  }
  for (const [display, value, exact] of [['12,437 users', 12437, true], ['12437', 12437, true], ['$12,437', 12437, true], ['12k', 12, false],
    ['12 million', 12, false], ['-$5', -5, true], ['$5', -5, false], ['-5', 5, false], ['112437', 12437, false], ['1.12437', 12437, false], ['many', 3, false], ['3 of 9', 3, true]]) {
    assert.equal(shown(display, value) === display, exact, `${display} ${value}`);
  }
});

test('sums, differences and order use exact decimals', () => {
  assert.equal(add(0.1, 0.2), 0.3);
  assert.equal(String(add(9007199254740991, 1)), '9007199254740992');
  assert.equal(fmt(subtract(1e15, 0.1)), '999,999,999,999,999.9');
  assert.equal(compare('123456789012345678', '123456789012345679'), -1);
  const days = [12345678901.23, 0.01, 0.02].map((count, i) => ({ date: `2026-06-0${i + 1}`, count }));
  assert.match(flat(lines('activity', { days })), /Total 12,345,678,901\.26, most 12,345,678,901\.23 on Jun 1/);
  const near = parseJson('{"items":[{"label":"a","value":123456789012345678},{"label":"b","value":123456789012345679}]}');
  assert.match(lines('rank', near, { width: 72 })[0], /^b/);
});
