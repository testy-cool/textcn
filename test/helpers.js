import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { renderLines } from '../src/index.js';

const dir = new URL('../examples/components/', import.meta.url);
export const fixtures = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json'))
  .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(new URL(f, dir), 'utf8')).props]));
export const upstream = JSON.parse(readFileSync(new URL('../catalog/mdxcn-components.json', import.meta.url), 'utf8')).components;

// Fields that pick a drawing style or a state. Their value is not printed as text.
const SETTINGS = new Set(['tone', 'state', 'sign', 'type', 'kind', 'align', 'palette', 'size', 'component', 'frame', 'style']);
/** Every string of data in the props, with whitespace removed. */
export function dataStrings(v, key = '', out = []) {
  if (typeof v === 'string') { if (!SETTINGS.has(key)) out.push(v); }
  else if (Array.isArray(v)) v.forEach((x) => dataStrings(x, key, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) dataStrings(x, k, out);
  return out;
}
// Components that print code or JSON. Those lines are never broken, so they may be wider than the message.
export const VERBATIM = new Set(['terminal', 'annotate', 'endpoint', 'frame']);
export const squash = (s) => s.replace(/[\s\u2800\u200b│|┃╎]/g, '');

// Data that is drawn or reformatted instead of printed as given. Checked in accuracy.test.js.
const REFORMATTED = { uptime: ['days'], activity: ['days'], timer: ['at', 'now'], countdown: ['to', 'now', 'done'], annotate: ['code'] };
const printed = (slug, props) =>
  dataStrings(Object.fromEntries(Object.entries(props).filter(([k]) => !REFORMATTED[slug]?.includes(k))));

export function assertAllText(slug, props, w, options = {}) {
  const out = squash(renderLines(slug, props, { width: w, ...options }).join(''));
  for (const s of printed(slug, props)) assert.ok(out.includes(squash(s)), `${slug} at ${w} lost "${s}"\n${out}`);
}
