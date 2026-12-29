// Writes examples/rendered/*.md and docs/catalog.md from the example inputs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { definitions, render, renderDocument, resolve, schema } from '../src/index.js';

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
save('examples/rendered/demo.md', `# demo.json for WhatsApp\n\n${renderDocument(json('examples/demo.json')).join('\n\n')}`);

const notes = json('catalog/adaptations.json');
const rows = json('catalog/mdxcn-components.json').components.map((c) => {
  const slug = resolve(c.slug);
  const { required, properties } = schema(slug);
  const fields = Object.keys(properties).map((k) => (required.includes(k) ? `**${k}**` : k)).join(', ');
  return `| ${c.name} | \`${slug}\` | ${notes[slug]} | ${fields} |`;
});
save('docs/catalog.md', `# Component map

All ${rows.length} entries of the MDXCN catalog, read on 2026-12-29, have a text renderer. No component is excluded.
Required props are bold. \`textcn schema <name>\` prints the full shape and \`textcn example <name>\` prints working input.

| MDXCN | textcn | In text | Props |
| --- | --- | --- | --- |
${rows.join('\n')}

## Left out because it is not text

- React, MDX, Comark and Knap wrappers, and the shadcn installer.
- Color and palettes. An accent becomes the mark \`◂\`. \`palette\`, \`size\` and \`stretch\` are accepted and ignored.
- Motion and ticking clocks. \`timer\` and \`countdown\` are snapshots that state when they were taken.
- The dashed frame around every component. \`frame\` draws a border only when asked.

## Different input

- Graph components take the props used in the published MDXCN examples. Other React props are rejected by name. \`frame\` takes \`text\` or \`child\` instead of React children.
- Content components take structured fields instead of a Markdown \`body\`. \`callout\` and \`quote\` keep \`body\` as plain text.
- The MDXCN Markdown grammar (\`**now**\`, \`- label: value\`) is not parsed.
- Rows of the wrong length, unknown fields and impossible dates are errors, so nothing is dropped in silence.`);
