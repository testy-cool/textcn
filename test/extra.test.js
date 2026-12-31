// The components that textcn adds to MDXCN.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, renderLines as lines } from '../src/index.js';
import { qr } from '../src/qr.js';
import { fixtures } from './helpers.js';

const wide = { mode: 'terminal' };
const text = (...args) => lines(...args).join('\n');

test('big draws digits, and writes the number when it does not fit or cannot be drawn', () => {
  assert.deepEqual(lines('big', { value: 47 }), ['█ █ ▀▀█', '▀▀█   █', '  ▀   ▀']);
  assert.deepEqual(lines('big', { value: '3 kg' })[2], '▀▀▀ kg');
  assert.deepEqual(lines('big', { value: 1234567890 }), ['1,234,567,890']);
  assert.deepEqual(lines('big', { value: 'soon' }), ['soon']);
  assert.deepEqual(lines('big', { value: 47 }, { preset: 'accessible' }), ['47']);
});

test('columns are as tall as their value, and zero has no column', () => {
  const out = lines('columns', { height: 4, items: [{ label: 'a', value: 4 }, { label: 'b', value: 2 }, { label: 'c', value: 0 }] });
  const tall = (x) => out.filter((l) => l[x] === '█').length;
  assert.deepEqual([tall(0), tall(6), tall(12)], [4, 2, 0]);
  assert.match(out.at(-3), /0/);
});

test('quadrant keeps every point in its own quarter, also when they share a place', () => {
  const items = Array.from({ length: 9 }, (_, i) => ({ label: `item ${i}`, x: 4.99, y: 5 })).concat({ label: 'far', x: 10, y: 0 });
  for (const width of [24, 28, 61, 72]) {
    const out = lines('quadrant', { items }, { width });
    const at = out.findIndex((l) => l.includes('┼'));
    const middle = out[at].indexOf('┼');
    for (let n = 1; n <= 10; n++) {
      const y = out.slice(0, 11).findIndex((l) => new RegExp(`(^|\\D)${n}(\\D|$)`).test(l));
      const x = out[y].search(new RegExp(`(?<!\\d)${n}(?!\\d)`));
      assert.ok(n < 10 ? y <= at && x < middle : y > at && x > middle, `${width}: ${n} is at ${x}, ${y}\n${out.join('\n')}`);
    }
  }
  assert.throws(() => lines('quadrant', { items: [{ label: 'a', x: 11, y: 1 }] }), /items\[0\]\.x is above the max of 10/);
});

test('treemap boxes are about as large as their share', () => {
  const out = lines('treemap', { items: [{ label: 'a', value: 75 }, { label: 'b', value: 25 }] }, wide);
  const [a, b] = out[1].split('│').slice(1, 3).map((s) => s.length);
  assert.ok(Math.abs(a / (a + b) - 0.75) < 0.03, `${a} and ${b}`);
  const many = Array.from({ length: 30 }, (_, i) => ({ label: `part ${i}`, value: i }));
  const listed = text('treemap', { items: many });
  for (const { label } of many) assert.ok(listed.includes(label));
});

test('sequence points each arrow the right way and lists the steps when it is too wide', () => {
  const out = lines('sequence', { steps: [{ from: 'A', to: 'B', label: 'ask' }, { from: 'B', to: 'A', label: 'tell', reply: true }, { from: 'B', to: 'B', label: 'think' }] }, wide);
  assert.ok(out.some((l) => /├─+►│/.test(l)) && out.some((l) => /│◄╌+┤/.test(l)) && out.some((l) => l.includes('├── think')));
  assert.match(text('sequence', fixtures.sequence, { width: 20 }), /1\. App → API\n {3}sign in/);
  assert.throws(() => lines('sequence', { actors: ['A'], steps: [{ from: 'A', to: 'B', label: 'x' }] }), /to is not one of the actors: A/);
});

test('candles refuse impossible prices and sum up the change', () => {
  assert.match(text('candles', fixtures.candles), /last 118 {2}\+18 \(\+18%\)/);
  assert.throws(() => lines('candles', { candles: [{ open: 5, high: 4, low: 1, close: 2 }] }), /high is below another price/);
  assert.throws(() => lines('candles', { candles: [{ open: 5, high: 6, low: 5.5, close: 6 }] }), /low is above another price/);
});

test('spread shows the median, the range and both ends of every line', () => {
  const props = { items: [{ label: 'even', values: [4, 1, 3, 2] }, { label: 'odd', values: [9, 1, 5] }] };
  assert.match(text('spread', props, wide), /even {2}├.*┤ .* 2\.5 {2}\(1 to 4\)\nodd {3}├.*┤ .* 5 {2}\(1 to 9\)\n {6}1 +9\n/);
  assert.match(text('spread', props), /even.* 2\.5\n[^]*even {2}1 to 4\nodd {3}1 to 9/);
});

test('flame puts each part under its whole', () => {
  const props = { label: 'all', value: 100, children: [{ label: 'left', value: 50, children: [{ label: 'deep', value: 25 }] }, { label: 'right', value: 50 }] };
  const out = lines('flame', props, wide);
  assert.equal(out[3].indexOf('left'), out[5].indexOf('deep'));
  assert.ok(Math.abs(out[3].indexOf('│', 1) - 36) <= 1, out[3]);
  assert.match(text('flame', props), /^all {2}100\n├─ left {2}50 {2}50%\n│ {2}└─ deep/);
  assert.throws(() => lines('flame', { label: 'a', value: 1, children: [{ label: 'b', value: 2 }] }), /flame\.children add up to 2, more than their parent's 1/);
});

test('day sorts, counts free time and points out overlaps', () => {
  const event = (label, start, end) => ({ label, start, end });
  const out = text('day', { events: [event('late', '12:00', '13:00'), event('early', '9:00', '10:30'), event('both', '12:30', '14:00')] }, wide);
  assert.ok(out.indexOf('early') < out.indexOf('late'));
  assert.match(out, /1 h 30 min free\n[^]*\(overlaps by 30 min\)[^]*1 h 30 min free between 09:00 and 14:00/);
  assert.throws(() => lines('day', { events: [event('x', '10:00', '09:00')] }), /events\[0\]\.end must be after its start/);
  assert.throws(() => lines('day', { events: [event('x', '10:00', '25:00')] }), /must be a time such as 09:30/);
});

test('overlap counts each set over all its groups', () => {
  assert.match(text('overlap', fixtures.overlap), /● ○ ○ {2}■+ +38\n/);
  assert.match(text('overlap', fixtures.overlap), /A {2}Tool A {2}131 in all\nB {2}Tool B {2}99 in all/);
  assert.throws(() => lines('overlap', { sets: ['a', 'b'], rows: [{ in: ['c'], value: 1 }] }), /rows\[0\]\.in has "c"\. Known: a, b/);
});

test('ridge is highest where most values are', () => {
  const out = lines('ridge', { items: [{ label: 'low', values: [1, 1, 1, 1, 10] }, { label: 'high', values: [1, 10, 10, 10, 10] }] });
  assert.ok(out[0].indexOf('█') < out[1].indexOf('█'));
  assert.match(out[0], /^low .* 1$/);
});

test('a rank with a max draws what is missing', () => {
  assert.match(text('rank', { max: 100, items: [{ label: 'a', value: 50 }] }), /■{9,10}·{9,10}|■+·+/);
  assert.throws(() => lines('rank', { max: 1, items: [{ label: 'a', value: 2 }] }), /items\[0\]\.value is above the max of 1/);
});

test('branches fork, cross and merge', () => {
  const commits = [
    { label: 'm3', merge: 'b' }, { label: 'a2', branch: 'a' }, { label: 'b1', branch: 'b' }, { label: 'a1', branch: 'a' }, { label: 'm1', branch: 'main' },
  ];
  assert.deepEqual(lines('branches', { commits }), [
    '●─╮    m3 (main)', '│ │ ●  a2 (a)', '│ ● │  b1 (b)', '├─╯ │', '│   ●  a1', '├───╯', '●      m1']);
  assert.throws(() => lines('branches', { commits: [{ label: 'x', merge: 'gone' }, { label: 'y' }] }), /merge is "gone", which has no older commit/);
});

test('track goes down the page when it does not fit across', () => {
  assert.match(text('track', fixtures.track, wide), /●━+●━+◉╌+○/);
  assert.match(text('track', fixtures.track), /^ORDER 1042\n\n● {2}Ordered\n/);
});

// All sizes were read back with zxing-cpp on 2026-12-31. This keeps the encoder from changing.
test('qr has the size its text needs and the marks a reader looks for', () => {
  for (const [length, size] of [[14, 21], [17, 21], [18, 25], [53, 29], [78, 33], [271, 57]]) {
    const m = qr('x'.repeat(length));
    assert.equal(m.length, size, `${length} bytes`);
    for (const [x, y] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
      assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((i) => Number(m[y + 3][x + i])).join(''), '1011101');
    }
  }
  assert.equal(qr('x'.repeat(272)), null);
  assert.equal(qr('https://mdxcn.dev').map((r) => parseInt(r.map(Number).join(''), 2).toString(36)).join(' '), '18osf mvcx wtb1 wsbh wt3x mu69 18prz lc 16mcd gy67 rc7f wkru fvq1 3v4 18nio mu9q wo45 wr34 ws9w mzu9 18qjg');
});

test('qr writes only the link when it cannot be drawn', () => {
  const link = `https://example.com/${'a'.repeat(60)}`;
  assert.match(text('qr', { text: link }).replace(/\n/g, ''), /a{4}A QR code needs 41 ?columns/);
  assert.doesNotMatch(text('qr', { text: link }, { preset: 'accessible' }), /█/);
});

test('the new components survive every preset without blank gaps in dense', () => {
  for (const [slug, props] of Object.entries(fixtures)) for (const preset of Object.keys(PRESETS)) assert.ok(lines(slug, props, { preset }).length, `${slug} ${preset}`);
  assert.ok(lines('candles', fixtures.candles, { preset: 'dense' }).length >= 12);
});
