// Writes examples/rendered/*.md and docs/catalog.md from the example inputs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { MAX_WIDTH, MIN_WIDTH, MODES, PRESETS, definitions, extras, recipes, render, renderDocument, resolve, schema } from '../src/index.js';

const root = new URL('../', import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const save = (path, body) => writeFileSync(new URL(path, root), `${body.trim()}\n`);
mkdirSync(new URL('examples/rendered/', root), { recursive: true });

const variants = {
  whatsapp: {}, telegram: { mode: 'telegram' }, discord: { mode: 'discord' }, terminal: { mode: 'terminal' },
  'whatsapp-ascii': { charset: 'ascii' }, 'whatsapp-light': { theme: 'light' }, 'whatsapp-playful': { theme: 'playful' },
};
for (const [name, options] of Object.entries(variants)) {
  const wrap = (s) => (options.mode === 'terminal' ? `\`\`\`\n${s}\n\`\`\`` : s);
  const parts = Object.keys(definitions).map((slug) =>
    `## ${slug}\n\n${wrap(render(slug, json(`examples/components/${slug}.json`).props, options))}`);
  save(`examples/rendered/${name}.md`, `# ${name}\n\n${parts.join('\n\n')}`);
}
const workout = json('examples/recipes/workout-tracker.json');
for (const preset of Object.keys(PRESETS)) {
  const parts = Object.keys(definitions).map((slug) =>
    `## ${slug}\n\n${render(slug, json(`examples/components/${slug}.json`).props, { preset })}`);
  save(`examples/rendered/preset-${preset}.md`,
    `# ${preset} preset for WhatsApp\n\n## workout-tracker recipe\n\n${renderDocument(workout, { preset }).join('\n\n')}\n\n${parts.join('\n\n')}`);
}
save('examples/rendered/decide.md', `# decide recipe\n\n## Terminal\n\n\`\`\`\n${renderDocument(json('examples/recipes/decide.json'), { mode: 'terminal' })[0]}\n\`\`\`\n\n## WhatsApp\n\n${renderDocument(json('examples/recipes/decide.json'))[0]}`);
const drawn = Object.keys(recipes).filter((name) => !['decide', 'workout-tracker'].includes(name)).map((name) => {
  const doc = json(`examples/recipes/${name}.json`);
  return `## ${name}\n\n${recipes[name].description}\n\n\`\`\`\n${renderDocument(doc, { mode: 'terminal' })[0]}\n\`\`\`\n\nIn WhatsApp:\n\n${renderDocument(doc)[0]}`;
});
save('examples/rendered/blocks.md', `# Blocks\n\n${drawn.join('\n\n')}`);
const markers = json('examples/calendar-markers.json');
save('examples/rendered/calendar-markers.md', `# Calendar markers\n\n${[28, 24, 12].map((width) =>
  `## ${width} columns\n\n${renderDocument(markers, { width }).join('\n\n')}`).join('\n\n')}`);
save('examples/rendered/narrow-ids.md', `# Long IDs at 12 columns\n\n${renderDocument(json('examples/narrow-ids.json'), { width: 12 }).join('\n\n')}`);
save('examples/rendered/demo.md', `# demo.json for WhatsApp\n\n${renderDocument(json('examples/demo.json')).join('\n\n')}`);

const notes = json('catalog/adaptations.json');
const row = (slug) => {
  const { required, properties } = schema(slug);
  const fields = Object.keys(properties).map((k) => (required.includes(k) ? `**${k}**` : k)).join(', ');
  return `| \`${slug}\` | ${notes[slug]} | ${fields} |`;
};
const rows = json('catalog/mdxcn-components.json').components.map((c) => `| ${c.name} ${row(resolve(c.slug))}`);
save('docs/catalog.md', `# Component map

All ${rows.length} entries of the MDXCN catalog, read on 2026-12-29, have a text renderer. No component is excluded.
Required props are bold. \`textcn schema <name>\` prints the full shape and \`textcn example <name>\` prints working input.

| MDXCN | textcn | In text | Props |
| --- | --- | --- | --- |
${rows.join('\n')}

## Added by textcn

MDXCN has no counterpart for these.

| textcn | In text | Props |
| --- | --- | --- |
${extras.map(row).join('\n')}

## Left out because it is not text

- React, MDX, Comark and Knap wrappers, and the shadcn installer.
- Color and palettes. An accent becomes the mark \`◂\`. \`palette\`, \`size\` and \`stretch\` are accepted and ignored.
- Motion and ticking clocks. \`timer\` and \`countdown\` are snapshots that state when they were taken.
- The dashed frame around every component. \`frame\` draws a border only when asked.

## Different input

- Graph components take the props used in the published MDXCN examples. Other React props are rejected by name. \`frame\` takes \`text\` or \`child\` instead of React children.
- Content components take structured fields instead of a Markdown \`body\`. \`callout\` and \`quote\` keep \`body\` as plain text.
- The MDXCN Markdown grammar (\`**now**\`, \`- label: value\`) is not parsed.
- Rows of the wrong length, unknown fields and impossible dates are errors, so nothing is dropped in silence.
- \`rank.order\`, \`calendar.marker\`, \`calendar.compact\` and \`calendar.weekdays\` are additions of textcn.`);

// What the Hermes plugin shows the model. The library checks every call against the same schemas.
const pluginOptions = {
  mode: { type: 'string', enum: Object.keys(MODES), description: 'App the text is for. Default whatsapp' },
  preset: { type: 'string', enum: Object.keys(PRESETS), description: 'Look. minimal: no bars. dashboard: underlined titles. dense: fewest lines. uwu: emoji and cute words. accessible: words instead of marks, for screen readers' },
  plain: { type: 'boolean', description: 'Simpler wording for the words textcn adds' },
  width: { type: 'integer', minimum: MIN_WIDTH, maximum: MAX_WIDTH, description: 'Columns. Leave out unless lines break on the phone of the reader' },
};
writeFileSync(new URL('hermes/textcn/schemas.json', root), `${JSON.stringify({
  components: Object.keys(definitions),
  recipes: Object.fromEntries(Object.entries(recipes).map(([name, r]) => [name, { description: r.description, schema: r.schema }])),
  options: pluginOptions,
}, null, 2)}\n`);
