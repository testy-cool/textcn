// textcn: MDXCN components as plain Unicode text.
// Component catalog and data shapes adapted from MDXCN, MIT License,
// Copyright (c) 2026 Keshav Bagaade. Full text in ../LICENSE.
import { charts } from './charts.js';
import { content } from './content.js';
import { extra } from './extra.js';
import { InputError, MIN_WIDTH, fail, spaced } from './layout.js';
import { Exact, jsonText, settle, unsafe } from './number.js';
import { recipes } from './recipes.js';
import { check } from './schema.js';
import { structure } from './structure.js';
import { clean, longestNumber, maxWidth, width, wrap } from './text.js';
import { ASCII, PRESETS, THEMES, WORDS } from './themes.js';
import { parseDate, time } from './time.js';

export { InputError, MIN_WIDTH, fail } from './layout.js';
export { graphemes, width, wrap } from './text.js';
export { PRESETS, THEMES } from './themes.js';
export { Exact, parseJson } from './number.js';
export { plain } from './plain.js';
export { recipes } from './recipes.js';

export const definitions = { ...content, ...structure, ...charts, ...time, ...extra };
/** Components that MDXCN does not have. */
export const extras = Object.keys(extra);

/** width: default columns. limit: longest message, in UTF-16 units. */
export const MODES = {
  whatsapp: { width: 28, fence: true, limit: 65536 },
  telegram: { width: 32, fence: true, limit: 4096, escape: (s) => s.replace(/[\\`]/g, '\\$&') },
  discord: { width: 40, fence: true, limit: 2000 },
  terminal: { width: 72, fence: false, limit: Infinity },
};
export const MAX_WIDTH = 200;

/** Accepts rank, graph-rank, graph_rank and GraphRank. */
export function resolve(name) {
  if (typeof name !== 'string') fail('The component name must be a string');
  const slug = name.replace(/^graph(?=[-_A-Z])[-_]?/i, '').toLowerCase();
  if (!Object.hasOwn(definitions, slug)) {
    fail(`Unknown component "${name}". Known: ${Object.keys(definitions).join(', ')}`);
  }
  return slug;
}

// Data a component prints as JSON stays as given: printJson escapes its control characters.
// Code keeps its tabs. Everything else is made safe to print.
function cleanProps(slug, props) {
  const { raw = [], code = [] } = definitions[slug] ?? {};
  if (!props || typeof props !== 'object' || Array.isArray(props)) return props;
  const given = (k, v) => (!raw.includes(k) ? undefined : typeof v === 'object' ? v : typeof v === 'string' ? jsonText(v) : undefined);
  return Object.fromEntries(Object.entries(props).map(([k, v]) =>
    [clean(k), given(k, v) ?? deepClean(v, `${slug}.${k}`, code.includes(k) ? '\t' : undefined)]));
}

function deepClean(v, path, tab) {
  if (typeof v === 'string') return clean(v, tab);
  if (typeof v === 'number') return !Number.isFinite(v) || (Number.isInteger(v) && !Number.isSafeInteger(v)) ? unsafe(v, path) : v;
  if (typeof v === 'bigint' || v instanceof Exact) return settle(v);
  if (Array.isArray(v)) return v.map((x, i) => deepClean(x, `${path}[${i}]`, tab));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [clean(k), deepClean(x, `${path}.${k}`, tab)]));
  return v;
}

const pick = (table, name, what) => (typeof name !== 'string' ? fail(`${what} must be a string`) : Object.hasOwn(table, name) ? table[name]
  : fail(`Unknown ${what} "${name}". Known: ${Object.keys(table).join(', ')}`));

const OPTIONS = ['mode', 'width', 'theme', 'charset', 'now', 'preset', 'plain'];
const DEFAULT = { bars: true, charts: true, words: 'normal' };
function settings(options) {
  for (const key of Object.keys(options)) {
    if (!OPTIONS.includes(key)) fail(`Unknown option "${key}". Known: ${OPTIONS.join(', ')}`);
  }
  const { mode: name = 'whatsapp', theme = 'quiet', charset = 'unicode', now = Date.now(), preset, plain } = options;
  const mode = pick(MODES, name, 'mode');
  const w = options.width === undefined ? mode.width : options.width instanceof Exact ? settle(options.width) : options.width;
  if (!Number.isInteger(w) || w < MIN_WIDTH || w > MAX_WIDTH) fail(`width must be a whole number from ${MIN_WIDTH} to ${MAX_WIDTH}`);
  if (preset !== undefined && options.theme !== undefined) fail('preset already sets the theme. Leave one of them out');
  if (plain !== undefined && typeof plain !== 'boolean') fail('plain must be true or false');
  const look = preset === undefined ? DEFAULT : pick(PRESETS, preset, 'preset');
  // Without charts the marks are words, which are ASCII already.
  const g = pick({ unicode: look.g ?? pick(THEMES, theme, 'theme'), ascii: look.charts ? ASCII : look.g }, charset, 'charset');
  const at = typeof now === 'string' ? parseDate(now, 'now') : now instanceof Date ? now.getTime() : now;
  if (typeof at !== 'number' || Number.isNaN(new Date(at).getTime())) fail('now must be an ISO date, a Date or milliseconds');
  const words = WORDS[plain ? 'plain' : plain === false && look.words === 'plain' ? 'normal' : look.words];
  return { mode, w, g, look, words, now: at, fixed: options.now !== undefined, chat: mode.fence, ...verbatim() };
}

/** Lines of code are printed whole, even when they are wider than the message. This remembers which. */
function verbatim() {
  const kept = new Set();
  kept.blocks = 0;
  return { kept, verbatim: (lines) => { kept.blocks++; lines.forEach((l) => kept.add(l)); return lines; } };
}

function validated(name, schema, input) {
  const props = cleanProps(name, input);
  const error = check(schema, props, name);
  return error ? fail(error) : props;
}

function titled(title, body, c) {
  if (!title) return body;
  const head = wrap(title, c.w);
  if (c.look.underline) return [...head, c.g.rule.repeat(maxWidth(head)), ...body];
  return c.look.dense || c.section ? [...head, ...body] : [...head, '', ...body];
}

function draw(name, input, c) {
  const slug = resolve(name);
  const def = definitions[slug];
  const props = validated(slug, def.schema, input);
  const child = (spec, w) => {
    if (w < MIN_WIDTH) fail(`frame leaves ${w} columns for its child, at least ${MIN_WIDTH} are needed`);
    return draw(spec.component, spec.props, { ...c, w });
  };
  const before = c.kept.blocks;
  let body = def.render(props, { ...c, child })
    .map((l) => (def.keepSpaces || c.kept.has(l) ? l : l.replace(/[ \u2800]+$/, '')));
  if (c.look.dense && c.kept.blocks === before) body = body.filter(Boolean);
  const lines = titled(def.heading ? def.heading(props) : props.title, body, c);
  // Code and long numbers are never cut, so only they may be wider than the message.
  const wide = lines.find((l) => width(l) > c.w && !c.kept.has(l) && longestNumber(l) <= c.w / 2);
  if (wide !== undefined) throw new Error(`${slug} drew a line wider than ${c.w} columns. This is a textcn bug`);
  return lines;
}

function drawRecipe(name, input, c) {
  const recipe = pick(recipes, name, 'recipe');
  const props = validated(name, recipe.schema, input);
  const body = spaced(recipe.compose(props, c).filter(Boolean).map((b) => b.lines ?? draw(b.component, b.props, { ...c, section: true })));
  return props.title ? [...wrap(props.title, c.w), '', ...body] : body;
}

/** Lines of one component, without a fence. */
export const renderLines = (component, props, options = {}) =>
  draw(component, props, settings(options));

// Three backticks in prose would end the fence early. pack refuses them in code.
const guard = (s) => s.replace(/`{3,}/g, (run) => run.match(/`{1,2}/g).join('\u200b'));
const fenced = (lines, mode) => {
  const body = lines.join('\n');
  if (!mode.fence) return body;
  return `\`\`\`\n${mode.escape ? mode.escape(body) : guard(body)}\n\`\`\``;
};

/** Lines as messages, each within the app's length limit. */
function pack(lines, c) {
  if (c.mode.fence && !c.mode.escape && lines.some((l) => c.kept.has(l) && l.includes('```'))) {
    fail('The code holds three backticks in a row, which would end the code block of the message. '
      + 'textcn does not change code. Use telegram or terminal mode, or send the code as a file');
  }
  let rest = lines;
  const out = [];
  while (rest.length) {
    let n = rest.length;
    if (fenced(rest, c.mode).length > c.mode.limit) {
      // Largest part that fits, moved back to a blank line when one is in its second half.
      let lo = 1;
      let hi = rest.length;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (fenced(rest.slice(0, mid), c.mode).length <= c.mode.limit) lo = mid;
        else hi = mid - 1;
      }
      n = lo;
      if (fenced(rest.slice(0, 1), c.mode).length > c.mode.limit) {
        fail(`One line of code has ${rest[0].length} characters. A message holds ${c.mode.limit}, and breaking the line would change it`);
      }
      const blank = rest.lastIndexOf('', lo);
      if (blank > lo / 2) n = blank;
    }
    out.push(fenced(rest.slice(0, n), c.mode));
    rest = rest.slice(n);
    while (rest[0] === '' && !c.kept.has('')) rest = rest.slice(1);
  }
  return out;
}

/** One component as an array of messages. */
export function renderMessages(component, props, options = {}) {
  const c = settings(options);
  return pack(draw(component, props, c), c);
}

/** One component as text ready to send. Longer than one message: parts are separated by a blank line. */
export const render = (component, props, options = {}) => renderMessages(component, props, options).join('\n\n');

/** A recipe as an array of messages: one, or more when it is longer than the app allows. */
export function renderRecipe(recipe, props, options = {}) {
  const c = settings(options);
  return pack(drawRecipe(recipe, props, c), c);
}

/**
 * { component, props, options? } or { recipe, props, options? }, an array of them, or
 * { options?, blocks, combine? }. Returns an array of messages, or one message when combine is true.
 */
export function renderDocument(input, options = {}) {
  const doc = Array.isArray(input) ? { blocks: input } : input;
  if (!doc || typeof doc !== 'object') fail('Input must be a JSON object or array');
  if (doc.blocks) {
    const extra = Object.keys(doc).find((k) => !['blocks', 'options', 'combine'].includes(k));
    if (extra) fail(`Unknown field "${extra}" next to blocks. Known: blocks, options, combine`);
  }
  if (![undefined, true, false].includes(doc.combine)) fail('combine must be true or false');
  const blocks = doc.blocks ?? [doc];
  if (!Array.isArray(blocks) || !blocks.length) fail('blocks must be a list with at least one item');
  const shared = doc.blocks ? doc.options : {};
  const c = doc.combine ? settings({ ...shared, ...options }) : null;
  const parts = blocks.map((b, i) => {
    const at = doc.blocks ? `blocks[${i}]: ` : '';
    const extra = Object.keys(b ?? {}).find((k) => !['component', 'recipe', 'props', 'options'].includes(k));
    if (!(b?.component || b?.recipe) || !b.props) fail(`${at}needs component and props, or recipe and props`);
    if (b.component && b.recipe) fail(`${at}has both component and recipe`);
    if (extra) fail(`${at}unknown field "${extra}". Put component data inside props`);
    if (c && b.options) fail(`${at}combined blocks share one set of options. Move options next to blocks`);
    try {
      const own = c ?? settings({ ...shared, ...b.options, ...options });
      const lines = b.recipe ? drawRecipe(b.recipe, b.props, own) : draw(b.component, b.props, own);
      return c ? lines : pack(lines, own);
    } catch (e) {
      if (e instanceof InputError) e.message = at + e.message;
      throw e;
    }
  });
  return c ? pack(spaced(parts), c) : parts.flat();
}

/** JSON Schema of the props of a component or recipe. */
export function schema(name) {
  const [title, def] = Object.hasOwn(recipes, name) ? [name, recipes[name]] : [resolve(name), definitions[resolve(name)]];
  return { $schema: 'https://json-schema.org/draft/2020-12/schema', title, ...def.schema };
}

/** Named renderers: rank(props, options) and so on, one per MDXCN component. */
export const components = Object.fromEntries(
  Object.keys(definitions).map((slug) => [slug, (props, options) => render(slug, props, options)]));
export const {
  callout, quote, steps, terminal, changelog, annotate, decision, chat, env, endpoint, keys, faq,
  flow, timeline, tree, gantt, board, stat, spec, check: checklist, diff, kpi, table, sheet, compare, matrix,
  invoice, rank, funnel, slope, bullet, score, waterfall, stack, spark, plot, meter, waffle, cells, bars,
  heatmap, activity, uptime, calendar, timer, countdown, frame,
  panels, flame, day, overlap, ridge, big, columns, quadrant, treemap, sequence, candles, spread, branches, track, qr,
} = components;
