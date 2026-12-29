// One test per problem found in the fourth review.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderDocument, renderLines as lines, renderRecipe, width } from '../src/index.js';
import { longestNumber, wrap } from '../src/text.js';

test('only a number wider than the line makes a line too wide', () => {
  assert.deepEqual(wrap('rack-a/order12345678', 12), ['rack-a/', 'order', '12345678']);
  for (const before of ['', 'a', 'order', 'rack-a/order', 'x-y/zz-long_name', '東京']) for (const digits of [1, 4, 8, 12, 18]) for (const after of ['', 'b', '-end/of.it', '99,5']) {
    const word = before + '123456789012345678'.slice(0, digits) + after;
    for (let w = 4; w <= 28; w++) {
      const out = wrap(word, w);
      assert.equal(out.join(''), word);
      for (const l of out) assert.ok(width(l) <= Math.max(w, longestNumber(l)), `${word} at ${w}: ${l}`);
      for (const l of out) assert.ok(width(l) <= w || width(l) === longestNumber(l), `${word} at ${w}: ${l}`);
    }
  }
});

test('compact calendars print each label once and keep every accent', () => {
  const notes = (marks, options) => { const out = lines('calendar', { year: 2026, month: 10, compact: true, marks }, options); return out.slice(out.indexOf('') + 1); };
  const day = (d, label, accent) => ({ day: d, label, ...(accent ? { accent } : {}) });
  for (const w of [12, 24, 28]) {
    const flat = (marks) => notes(marks, { width: w }).join(' ').replace(/\s+/g, ' ').trim();
    assert.equal(flat([day(3, 'Workout'), day(5, 'Workout', true), day(9, 'Workout')]), '* Workout 5 ◂');
    assert.equal(flat([day(3, 'Workout', true), day(5, 'Workout', true)]), '* Workout 3 ◂, 5 ◂');
    assert.equal(flat([day(3, 'push'), day(5, 'push', true), day(9, 'legs')]), '3, 5 ◂ push 9 legs');
    assert.equal(flat([day(5, 'run', true)]), '5 ◂ run');
  }
  assert.deepEqual(lines('calendar', { year: 2026, month: 10, marks: [day(3, 'Run'), day(5, 'Run', true)] }, { preset: 'accessible', width: 40 }),
    ['October 2026', 'Run  3, 5 (highlighted)']);
});

test('a highlighted workout stat is highlighted in every preset', () => {
  const props = { months: [{ month: '2026-10', days: [1] }], stats: [{ label: 'best', value: 5, accent: true }, { label: 'other', value: 6 }] };
  for (const [preset, mark] of [['minimal', '◂'], ['dashboard', '◂'], ['dense', '◂'], ['uwu', '✨'], ['accessible', '(highlighted)']]) {
    const text = renderRecipe('workout-tracker', props, { preset, width: 40 })[0];
    assert.match(text, /5 +best/);
    assert.ok(text.includes(`best ${mark}`), preset);
    assert.equal(text.split(mark).length, 2, preset);
  }
});

test('names must be strings', () => {
  const block = { component: 'meter', props: { value: 0.5 } };
  for (const options of [{ mode: ['terminal'] }, { preset: ['uwu'] }, { theme: ['light'] }, { charset: ['ascii'] }]) {
    assert.throws(() => renderDocument({ ...block, options }), /(mode|preset|theme|charset) must be a string/);
  }
  assert.throws(() => renderDocument({ ...block, component: ['meter'] }), /must be a string/);
  assert.throws(() => renderDocument({ recipe: ['workout-tracker'], props: {} }), /recipe must be a string/);
});
