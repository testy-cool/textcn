import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plain } from '../src/index.js';

test('plain keeps words, headings and bullets and drops the signs', () => {
  const reply = [
    '## Two **things** changed', '', 'It *works* now, see `src/app.js`.', '', '- **Speed**: twice as fast', '- [Docs](https://example.com/a_b_c)', '',
    '1. Stop it', '2. Start it:', '   ```bash', '   npm  start', '   ```', '', '| Page | Visits |', '|---|---:|', '| /docs | 12 |', '',
    '| Tool | Passed | Time |', '|---|---|---|', '| A | 9 | 2 s |', '', '---', '', '> [!NOTE]', '> Check it.', '', '- [x] Tests', '- [ ] Release',
  ].join('\n');
  assert.equal(plain(reply), [
    'TWO THINGS CHANGED', 'It works now, see src/app.js.', '', '• Speed: twice as fast', '• Docs (https://example.com/a_b_c)', '',
    '1. Stop it', '2. Start it:', '   npm  start', '', 'Page: Visits', '• /docs: 12', '', '• A: Passed 9, Time 2 s', '',
    'Note:', 'Check it.', '', '[x] Tests', '[ ] Release',
  ].join('\n'));
});

test('plain leaves signs that are part of the text', () => {
  for (const s of ['2 * 3 * 4 = 24', 'snake_case_name and __init__.py', 'a < b && c > d', 'Use <name> here', 'src/**/*.js', '5 | 6']) assert.equal(plain(s), s);
  assert.equal(plain('```\n**not bold** | # x\n```'), '**not bold** | # x');
  assert.equal(plain(''), '');
});
