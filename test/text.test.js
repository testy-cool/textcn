import { test } from 'node:test';
import assert from 'node:assert/strict';
import { graphemes, width, wrap } from '../src/text.js';
import { clean, wrapCode, wrapCodeBlock } from '../src/text.js';

test('width counts columns, not code units', () => {
  for (const [s, w] of [['abc', 3], ['東京', 4], ['한국', 4], ['ｱ', 1], ['Ａ', 2], ['é', 1], ['e\u0301', 1], ['👩‍👩‍👧‍👦', 2],
    ['🇷🇴', 2], ['1️⃣', 2], ['❤️', 2], ['❤', 1], ['👍🏽', 2], ['\u200b', 0], ['█·⠿─', 4], ['', 0]]) {
    assert.equal(width(s), w, JSON.stringify(s));
  }
});

test('wrap fills lines, splits long words and loses nothing', () => {
  assert.deepEqual(wrap('one two three', 7), ['one two', 'three']);
  assert.deepEqual(wrap('a\nb', 5), ['a', 'b']);
  assert.deepEqual(wrap('/usr/share/doc', 11), ['/usr/share/', 'doc']);
  assert.deepEqual(wrap('東京都の会', 4), ['東京', '都の', '会']);
  assert.ok(wrap('東京都、会', 6).every((l) => !l.startsWith('、')));
  const s = 'x👨‍👩‍👧y'.repeat(9);
  for (let w = 2; w < 12; w++) {
    const lines = wrap(s, w);
    assert.ok(lines.every((l) => width(l) <= w));
    assert.deepEqual(lines.flatMap(graphemes), graphemes(s));
  }
});

test('code keeps indentation and spacing', () => {
  assert.deepEqual(wrapCode('  a  b', 10), ['  a  b']);
  assert.deepEqual(wrapCode('    return value', 13), ['    return ', '      value']);
  // Too long for the next line as well: cut where the line ends.
  assert.deepEqual(wrapCode('    return value_one', 14), ['    return val', '      ue_one']);
  assert.deepEqual(wrapCodeBlock('a\n\n  b\n', 9), ['a', '', '  b']);
});

test('clean removes terminal escapes and control characters', () => {
  assert.equal(clean('\x1b[31mred\x1b[0m\x07 \x1b]0;title\x07ok\r\nnext\tcol'), 'red ok\nnext    col');
  assert.equal(clean('\ud800'), '\ufffd');
});
