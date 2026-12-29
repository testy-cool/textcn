// Every component in every preset: nothing is lost and nothing is too wide. Apart from components.test.js to run beside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, renderLines, width } from '../src/index.js';
import { VERBATIM, assertAllText, fixtures } from './helpers.js';

for (const preset of Object.keys(PRESETS)) {
  test(`${preset}: every component fits and keeps its text`, () => {
    for (const [slug, props] of Object.entries(fixtures)) for (const charset of ['unicode', 'ascii']) for (const w of [12, 16, 20, 24, 28, 32, 40, 72]) {
      const lines = renderLines(slug, props, { width: w, preset, charset });
      assert.ok(lines.length);
      if (!VERBATIM.has(slug)) for (const l of lines) assert.ok(width(l) <= w, `${slug} ${w}: "${l}"`);
      if (w < 48) assertAllText(slug, props, w, { preset, charset });
    }
  });
}
