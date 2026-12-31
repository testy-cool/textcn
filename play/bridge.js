// Answers the playground: one JSON request per line on standard input, one JSON answer per line on standard output.
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { InputError, MAX_WIDTH, MIN_WIDTH, MODES, PRESETS, THEMES, definitions, parseJson, recipes, renderDocument } from '../src/index.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function catalog() {
  const about = JSON.parse(read('catalog/adaptations.json'));
  return {
    items: [
      ...Object.keys(definitions).map((name) => ({ name, about: about[name], source: read(`examples/components/${name}.json`) })),
      ...Object.entries(recipes).map(([name, r]) => ({ name, about: r.description.split('. ')[0], source: read(`examples/recipes/${name}.json`), recipe: true })),
    ],
    widths: Object.fromEntries(Object.entries(MODES).map(([name, m]) => [name, m.width])),
    presets: Object.keys(PRESETS),
    themes: Object.keys(THEMES),
    min: MIN_WIDTH,
    max: MAX_WIDTH,
  };
}

/** What the reader sees: the message without its fence and without the escapes that Telegram removes. */
function seen(message, mode) {
  if (!mode.fence) return message;
  const body = message.slice(4, -4);
  return mode.escape ? body.replace(/\\([\\`])/g, '$1') : body;
}

function draw(document, options) {
  try {
    const messages = renderDocument(document, options);
    return { messages, seen: messages.map((m) => seen(m, MODES[options.mode])) };
  } catch (e) {
    if (e instanceof InputError) return { error: e.message };
    return { error: `textcn failed: ${e.message}` };
  }
}

function answer({ source, variants }) {
  if (source === undefined) return catalog();
  let document;
  try {
    document = parseJson(source);
  } catch (e) {
    return { results: variants.map(() => ({ error: e.message })) };
  }
  return { results: variants.map((options) => draw(document, options)) };
}

for await (const line of createInterface({ input: process.stdin })) {
  process.stdout.write(`${JSON.stringify(answer(JSON.parse(line)))}\n`);
}
