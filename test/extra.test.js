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

test('spread computes the median and the range', () => {
  const out = text('spread', { items: [{ label: 'even', values: [4, 1, 3, 2] }, { label: 'odd', values: [9, 1, 5] }] }, wide);
  assert.match(out, /even.* 2\.5\n/);
  assert.match(out, /odd.* 5\n/);
  assert.match(out, /even {2}1 to 4\nodd {3}1 to 9/);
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
