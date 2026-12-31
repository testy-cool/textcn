#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { MODES, PRESETS, THEMES, InputError, definitions, parseJson, plain, recipes, renderDocument, resolve, schema } from '../src/index.js';

const HELP = `textcn: MDXCN components as plain text for chat apps and terminals

textcn render [file|-]        Render JSON from a file or standard input
textcn plain [file|-]         Turn Markdown, such as an AI reply, into plain text
textcn play [file]            Try every component in the terminal, with live data (needs uv)
textcn list                   Component names
textcn recipes                Recipe names
textcn schema <name>          JSON Schema of the props of a component or recipe
textcn example <name>         Working JSON input for a component or recipe

Render options
  --component <name>   Input is only the props of this component
  --recipe <name>      Input is only the props of this recipe
  --mode <name>        ${Object.keys(MODES).join(', ')} (default whatsapp)
  --width <columns>    12 to 200 (default ${Object.entries(MODES).map(([k, m]) => `${k} ${m.width}`).join(', ')})
  --theme <name>       ${Object.keys(THEMES).join(', ')} (default quiet)
  --preset <name>      ${Object.keys(PRESETS).join(', ')}. Replaces --theme
  --plain              Simpler wording for the words textcn adds
  --ascii              Draw with ASCII characters only. Your own text is kept as written
  --now <ISO time>     Fixed clock for timer and countdown, replaces now in their props
  --json               Print {"messages": [...]}, one entry per message to send

Input
  {"component": "rank", "props": {"items": [{"label": "/docs", "value": 12400}]}}
  or {"recipe": "workout-tracker", "props": {...}}
  or {"options": {"mode": "telegram"}, "blocks": [{"component": "...", "props": {...}}]}
  Add "combine": true next to blocks to get one message
`;

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      component: { type: 'string' }, recipe: { type: 'string' }, preset: { type: 'string' }, plain: { type: 'boolean' }, mode: { type: 'string' }, width: { type: 'string' },
      theme: { type: 'string' }, now: { type: 'string' },
      ascii: { type: 'boolean' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, target, extra] = positionals;
  if (values.help || !command) process.stdout.write(HELP);
  else if (extra) throw new InputError(`Unexpected argument "${extra}"`);
  else if (command === 'play') {
    const project = fileURLToPath(new URL('../play', import.meta.url));
    if (!existsSync(project)) throw new InputError('The playground is not part of this copy of textcn');
    const { error, status } = spawnSync('uv', ['run', '--quiet', '--no-dev', '--project', project, 'textcn-play', ...(target ? [target] : [])], { stdio: 'inherit' });
    if (error) throw new InputError(error.code === 'ENOENT' ? 'textcn play needs uv: https://docs.astral.sh/uv/' : error.message);
    process.exitCode = status ?? 1;
  } else if (command === 'list') console.log(Object.keys(definitions).join('\n'));
  else if (command === 'recipes') console.log(Object.keys(recipes).join('\n'));
  else if (command === 'schema' || command === 'example') {
    if (!target) throw new InputError(`${command} needs the name of a component or recipe`);
    const file = Object.hasOwn(recipes, target) ? `recipes/${target}` : `components/${resolve(target)}`;
    if (command === 'schema') console.log(JSON.stringify(schema(target), null, 2));
    else process.stdout.write(readFileSync(new URL(`../examples/${file}.json`, import.meta.url), 'utf8'));
  } else if (command === 'plain') console.log(plain(readFileSync(!target || target === '-' ? 0 : target, 'utf8')));
  else if (command === 'render') {
    const source = readFileSync(!target || target === '-' ? 0 : target, 'utf8');
    const input = parseJson(source);
    const options = {};
    for (const key of ['mode', 'theme', 'now', 'preset', 'plain']) if (values[key] !== undefined) options[key] = values[key];
    if (values.width !== undefined) options.width = Number(values.width);
    if (values.ascii) options.charset = 'ascii';
    if (values.component && values.recipe) throw new InputError('Use --component or --recipe, not both');
    const name = values.component ? { component: values.component } : values.recipe && { recipe: values.recipe };
    const messages = renderDocument(name ? { ...name, props: input } : input, options);
    console.log(values.json ? JSON.stringify({ messages }, null, 2) : messages.join('\n\n'));
  } else throw new InputError(`Unknown command "${command}". Run textcn --help`);
} catch (e) {
  const expected = e instanceof InputError || e.code?.startsWith('ERR_PARSE_ARGS') || ['ENOENT', 'EACCES', 'EISDIR'].includes(e.code);
  if (!expected) throw e;
  console.error(`textcn: ${e.message}`);
  process.exitCode = 2;
}
