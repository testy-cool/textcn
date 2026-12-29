import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as textcn from '../src/index.js';
import { MODES, THEMES, components, definitions, render, renderLines, resolve, schema, width } from '../src/index.js';
import { dataStrings, fixtures, squash, upstream } from './helpers.js';

// Independent of src/text.js, so a broken splitter there cannot hide itself.
const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
const graphemes = (s) => Array.from(segmenter.segment(s), (x) => x.segment);

const slugs = Object.keys(definitions);
const WIDTHS = [12, 16, 20, 24, 28, 32, 40, 72];

// Data that is drawn or reformatted instead of printed as given. Checked in accuracy.test.js.
const REFORMATTED = { uptime: ['days'], activity: ['days'], timer: ['at', 'now'], countdown: ['to', 'now', 'done'], annotate: ['code'] };
const printed = (slug, props) =>
  dataStrings(Object.fromEntries(Object.entries(props).filter(([k]) => !REFORMATTED[slug]?.includes(k))));

function assertAllText(slug, props, w, options = {}) {
  const out = squash(renderLines(slug, props, { width: w, ...options }).join(''));
  for (const s of printed(slug, props)) assert.ok(out.includes(squash(s)), `${slug} at ${w} lost "${s}"\n${out}`);
}

test('every upstream component has a renderer, a named export and an example', () => {
  assert.equal(upstream.length, 47);
  const mapped = upstream.map((c) => resolve(c.slug));
  assert.deepEqual([...mapped].sort(), [...slugs].sort());
  for (const c of upstream) assert.equal(resolve(c.name === 'Graph' ? 'frame' : c.name), resolve(c.slug));
  assert.deepEqual(Object.keys(fixtures).sort(), [...slugs].sort());
  for (const slug of slugs) {
    assert.equal(textcn[slug === 'check' ? 'checklist' : slug], components[slug], slug);
    assert.equal(schema(slug).type, 'object');
  }
});

for (const slug of slugs) {
  test(`${slug}: fits and keeps its text at every width, theme and charset`, () => {
    for (const w of WIDTHS) {
      const props = slug === 'frame' && w < 16 ? { ...fixtures.frame, frame: 'rule' } : fixtures[slug];
      for (const theme of Object.keys(THEMES)) {
        for (const charset of ['unicode', 'ascii']) {
          const lines = renderLines(slug, props, { width: w, theme, charset });
          assert.ok(lines.length > 0);
          for (const l of lines) assert.ok(width(l) <= w, `${slug} ${w}: "${l}"`);
        }
      }
      if (w < 48) assertAllText(slug, props, w);
    }
  });

  test(`${slug}: ASCII mode draws only ASCII`, () => {
    const plain = JSON.parse(JSON.stringify(fixtures[slug]).replace(/[^\x00-\x7f]/g, '?'));
    for (const w of [16, 28, 72]) {
      assert.match(render(slug, plain, { width: w, charset: 'ascii', mode: 'terminal' }), /^[\x0a\x20-\x7e]*$/);
    }
  });
}

const HARD = [
  ['emoji', '👩‍👩‍👧‍👦🏳️‍🌈👍🏽🇷🇴1️⃣❤️'],
  ['CJK', '東京都の会議室、予約は「満席」です。한국어'],
  ['combining marks', 'Z͑ͫ̓a̐l̈go e\u0301 ñ\u0303 क्षत्रिय กำลัง'],
  ['long label', 'Supercalifragilisticexpialidocious/segment-that-never-ends_0123456789'],
];
// Replace labels only: values such as dates and states keep their format.
const LABELS = new Set(['label', 'title', 'body', 'text', 'why', 'note', 'question', 'answer', 'description', 'caption', 'by', 'source', 'who', 'meta', 'name']);
const swap = (v, s, key = '') => (typeof v === 'string' ? (LABELS.has(key) ? s : v)
  : Array.isArray(v) ? v.map((x) => swap(x, s, key))
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x, s, k)])) : v);

for (const [name, sample] of HARD) {
  test(`${name}: every component keeps whole graphemes at narrow widths`, () => {
    for (const slug of slugs) {
      const props = swap(fixtures[slug], sample);
      for (const w of [16, 20, 28, 40]) {
        assertAllText(slug, props, w);
        const known = new Set(graphemes(sample));
        // A cut grapheme leaves a mark, joiner or emoji part standing alone. ASCII letters occur anyway.
        const parts = new Set([...sample].filter((ch) => ch > '\x7f' && !known.has(ch)));
        for (const g of renderLines(slug, props, { width: w }).flatMap(graphemes)) {
          assert.ok(!parts.has(g), `${slug} at ${w} split a grapheme: ${JSON.stringify(g)}`);
        }
      }
    }
  });
}

test('default output is quiet: no emoji, no frame', () => {
  for (const slug of slugs) {
    const lines = renderLines(slug, fixtures[slug]).join('\n');
    assert.doesNotMatch(lines, /\p{Emoji_Presentation}|\ufe0f/u, slug);
    if (slug !== 'frame') assert.doesNotMatch(lines, /[┌┐┘╔╗]/, slug);
  }
  for (const glyph of Object.values(THEMES.quiet).flat()) {
    if (typeof glyph === 'string') assert.doesNotMatch(glyph, /\p{Emoji}/u, glyph);
  }
});

test('modes: WhatsApp is the default with 28 columns and a fence', () => {
  assert.equal(MODES.whatsapp.width, 28);
  const long = { body: 'word '.repeat(60) };
  for (const [mode, { width: w, fence }] of Object.entries(MODES)) {
    const lines = render('callout', long, { mode }).split('\n');
    if (fence) assert.deepEqual([lines[0], lines.at(-1)], ['```', '```']);
    else assert.ok(!lines.includes('```'));
    const longest = Math.max(...lines.map(width));
    assert.ok(longest <= w && longest > w - 5, `${mode}: ${longest}`);
  }
  assert.equal(render('callout', long), render('callout', long, { mode: 'whatsapp' }));
});
