import { readFileSync, readdirSync } from 'node:fs';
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
export const squash = (s) => s.replace(/[\s\u2800\u200b│|]/g, '');
