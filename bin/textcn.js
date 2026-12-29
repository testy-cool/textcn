#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { MODES, THEMES, InputError, definitions, renderDocument, resolve, schema } from '../src/index.js';

const HELP = `textcn: MDXCN components as plain text for chat apps and terminals

textcn render [file|-]        Render JSON from a file or standard input
textcn list                   Component names
textcn schema <component>     JSON Schema of a component's props
textcn example <component>    Working JSON input for a component

Render options
  --component <name>   Input is only the props of this component
  --mode <name>        ${Object.keys(MODES).join(', ')} (default whatsapp)
  --width <columns>    12 to 200 (default ${Object.entries(MODES).map(([k, m]) => `${k} ${m.width}`).join(', ')})
  --theme <name>       ${Object.keys(THEMES).join(', ')} (default quiet)
  --ascii              Draw with ASCII characters only. Your own text is kept as written
  --now <ISO time>     Fixed clock for timer and countdown, replaces now in their props
  --json               Print {"messages": [...]}, one entry per message to send

Input
  {"component": "rank", "props": {"items": [{"label": "/docs", "value": 12400}]}}
  or {"options": {"mode": "telegram"}, "blocks": [{"component": "...", "props": {...}}]}
`;

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      component: { type: 'string' }, mode: { type: 'string' }, width: { type: 'string' },
      theme: { type: 'string' }, now: { type: 'string' },
      ascii: { type: 'boolean' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, target, extra] = positionals;
  if (values.help || !command) process.stdout.write(HELP);
  else if (extra) throw new InputError(`Unexpected argument "${extra}"`);
  else if (command === 'list') console.log(Object.keys(definitions).join('\n'));
  else if (command === 'schema' || command === 'example') {
    if (!target) throw new InputError(`${command} needs a component name`);
    if (command === 'schema') console.log(JSON.stringify(schema(target), null, 2));
    else process.stdout.write(readFileSync(new URL(`../examples/components/${resolve(target)}.json`, import.meta.url), 'utf8'));
  } else if (command === 'render') {
    const source = readFileSync(!target || target === '-' ? 0 : target, 'utf8');
    let input;
    try { input = JSON.parse(source); } catch (e) { throw new InputError(`Input is not valid JSON: ${e.message}`); }
    const options = {};
    for (const key of ['mode', 'theme', 'now']) if (values[key] !== undefined) options[key] = values[key];
    if (values.width !== undefined) options.width = Number(values.width);
    if (values.ascii) options.charset = 'ascii';
    const messages = renderDocument(values.component ? { component: values.component, props: input } : input, options);
    console.log(values.json ? JSON.stringify({ messages }, null, 2) : messages.join('\n\n'));
  } else throw new InputError(`Unknown command "${command}". Run textcn --help`);
} catch (e) {
  const expected = e instanceof InputError || e.code?.startsWith('ERR_PARSE_ARGS') || ['ENOENT', 'EACCES', 'EISDIR'].includes(e.code);
  if (!expected) throw e;
  console.error(`textcn: ${e.message}`);
  process.exitCode = 2;
}
