// textcn: MDXCN components as plain Unicode text.
// Component catalog and data shapes adapted from MDXCN, MIT License,
// Copyright (c) 2026 Keshav Bagaade. Full text in ../LICENSE.
import { charts } from './charts.js';
import { content } from './content.js';
import { InputError, MIN_WIDTH, fail } from './layout.js';
import { check } from './schema.js';
import { structure } from './structure.js';
import { clean, maxWidth, wrap } from './text.js';
import { ASCII, THEMES } from './themes.js';
import { parseDate, time } from './time.js';

export { InputError, MIN_WIDTH } from './layout.js';
export { graphemes, width, wrap } from './text.js';
export { THEMES } from './themes.js';

export const definitions = { ...content, ...structure, ...charts, ...time };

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
  const slug = String(name).replace(/^graph(?=[-_A-Z])[-_]?/i, '').toLowerCase();
  if (!Object.hasOwn(definitions, slug)) {
    fail(`Unknown component "${name}". Known: ${Object.keys(definitions).join(', ')}`);
  }
  return slug;
}

// Data a component prints as JSON stays as given. JSON.stringify escapes its control characters.
function cleanProps(slug, props) {
  const raw = definitions[slug].raw ?? [];
  if (!props || typeof props !== 'object' || Array.isArray(props)) return props;
  return Object.fromEntries(Object.entries(props).map(([k, v]) =>
    [clean(k), raw.includes(k) && typeof v === 'object' ? v : deepClean(v)]));
}

function deepClean(v) {
  if (typeof v === 'string') return clean(v);
  if (Array.isArray(v)) return v.map(deepClean);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [clean(k), deepClean(x)]));
  return v;
}

const pick = (table, name, what) => (Object.hasOwn(table, name) ? table[name]
  : fail(`Unknown ${what} "${name}". Known: ${Object.keys(table).join(', ')}`));

const OPTIONS = ['mode', 'width', 'theme', 'charset', 'now'];
function settings(options) {
  for (const key of Object.keys(options)) {
    if (!OPTIONS.includes(key)) fail(`Unknown option "${key}". Known: ${OPTIONS.join(', ')}`);
  }
  const { mode: name = 'whatsapp', theme = 'quiet', charset = 'unicode', now = Date.now() } = options;
  const mode = pick(MODES, name, 'mode');
  const w = options.width ?? mode.width;
  if (!Number.isInteger(w) || w < MIN_WIDTH || w > MAX_WIDTH) fail(`width must be a whole number from ${MIN_WIDTH} to ${MAX_WIDTH}`);
  const g = pick({ unicode: pick(THEMES, theme, 'theme'), ascii: ASCII }, charset, 'charset');
  const at = typeof now === 'string' ? parseDate(now, 'now') : now instanceof Date ? now.getTime() : now;
  if (typeof at !== 'number' || Number.isNaN(new Date(at).getTime())) fail('now must be an ISO date, a Date or milliseconds');
  return { mode, w, g, now: at, fixed: options.now !== undefined, chat: mode.fence };
}

function draw(name, input, c) {
  const slug = resolve(name);
  const props = cleanProps(slug, input);
  const def = definitions[slug];
  const error = check(def.schema, props, slug);
  if (error) fail(error);
  const title = def.heading ? def.heading(props) : props.title;
  const child = (spec, w) => {
    if (w < MIN_WIDTH) fail(`frame leaves ${w} columns for its child, at least ${MIN_WIDTH} are needed`);
    return draw(spec.component, spec.props, { ...c, w });
  };
  const body = def.render(props, { ...c, child }).map((l) => (def.keepSpaces ? l : l.replace(/[ \u2800]+$/, '')));
  const lines = title ? [...wrap(title, c.w), '', ...body] : body;
  if (maxWidth(lines) > c.w) throw new Error(`${slug} drew a line wider than ${c.w} columns. This is a textcn bug`);
  return lines;
}

/** Lines of one component, without a fence. */
export const renderLines = (component, props, options = {}) =>
  draw(component, props, settings(options));

// Three backticks in the data would end the fence early.
const guard = (s) => s.replace(/`(?=`)/g, '`\u200b');
const fenced = (lines, mode) => {
  const body = lines.join('\n');
  if (!mode.fence) return body;
  return `\`\`\`\n${mode.escape ? mode.escape(body) : guard(body)}\n\`\`\``;
};

/** One component as an array of messages, each within the app's length limit. */
export function renderMessages(component, props, options = {}) {
  const c = settings(options);
  let rest = draw(component, props, c);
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
      const blank = rest.lastIndexOf('', lo);
      if (blank > lo / 2) n = blank;
    }
    out.push(fenced(rest.slice(0, n), c.mode));
    rest = rest.slice(n);
    while (rest[0] === '') rest = rest.slice(1);
  }
  return out;
}

/** One component as text ready to send. Longer than one message: parts are separated by a blank line. */
export const render = (component, props, options = {}) => renderMessages(component, props, options).join('\n\n');

/** { component, props, options? }, an array of them, or { options?, blocks }. Returns an array of messages. */
export function renderDocument(input, options = {}) {
  const doc = Array.isArray(input) ? { blocks: input } : input;
  if (!doc || typeof doc !== 'object') fail('Input must be a JSON object or array');
  const blocks = doc.blocks ?? [doc];
  if (!Array.isArray(blocks) || !blocks.length) fail('blocks must be a list with at least one item');
  const shared = doc.blocks ? doc.options : {};
  return blocks.flatMap((b, i) => {
    const at = doc.blocks ? `blocks[${i}]: ` : '';
    const extra = Object.keys(b ?? {}).find((k) => !['component', 'props', 'options'].includes(k));
    if (!b?.component || !b.props) fail(`${at}needs component and props`);
    if (extra) fail(`${at}unknown field "${extra}". Put component data inside props`);
    try {
      return renderMessages(b.component, b.props, { ...shared, ...b.options, ...options });
    } catch (e) {
      if (e instanceof InputError) e.message = at + e.message;
      throw e;
    }
  });
}

export function schema(component) {
  const slug = resolve(component);
  return { $schema: 'https://json-schema.org/draft/2020-12/schema', title: slug, ...definitions[slug].schema };
}

/** Named renderers: rank(props, options) and so on, one per MDXCN component. */
export const components = Object.fromEntries(
  Object.keys(definitions).map((slug) => [slug, (props, options) => render(slug, props, options)]));
export const {
  callout, quote, steps, terminal, changelog, annotate, decision, chat, env, endpoint, keys, faq,
  flow, timeline, tree, gantt, board, stat, spec, check: checklist, diff, kpi, table, sheet, compare, matrix,
  invoice, rank, funnel, slope, bullet, score, waterfall, stack, spark, plot, meter, waffle, cells, bars,
  heatmap, activity, uptime, calendar, timer, countdown, frame,
} = components;
