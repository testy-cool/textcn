// Started by tools.py with no arguments. One JSON request on standard input, one JSON answer on standard output.
import { readFileSync } from 'node:fs';
import { InputError, definitions, fail, parseJson, recipes, renderDocument, resolve, schema } from './engine/index.js';

const MAX_OUTPUT = 100_000;
const example = (path) => JSON.parse(readFileSync(new URL(`./examples/${path}.json`, import.meta.url), 'utf8')).props;

const actions = {
  render: ({ document }) => {
    const messages = renderDocument(document);
    const size = messages.reduce((n, m) => n + m.length, 0);
    if (size > MAX_OUTPUT) fail(`The result has ${size} characters, the limit is ${MAX_OUTPUT}. Draw less data`);
    return { messages };
  },
  // The name is looked up in the fixed lists before it becomes part of a file name.
  schema: ({ name }) => {
    const recipe = Object.hasOwn(recipes, name);
    const slug = recipe ? name : resolve(name);
    return { name: slug, props_schema: schema(slug), example_props: example(recipe ? `recipes/${slug}` : `components/${slug}`) };
  },
  names: () => ({ components: Object.keys(definitions), recipes: Object.keys(recipes) }),
};

let answer;
try {
  const request = parseJson(readFileSync(0, 'utf8'));
  answer = actions[request.action](request);
} catch (e) {
  if (!(e instanceof InputError)) console.error(e);
  answer = { error: e instanceof InputError ? e.message : 'textcn could not draw this. This is a bug in textcn' };
}
process.stdout.write(JSON.stringify(answer));
