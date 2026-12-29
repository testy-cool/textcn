// Numbers without rounding. JSON may hold more digits than a JavaScript number keeps, so parseJson
// returns those as Exact, and sums, differences and comparisons run on decimals instead of floats.
export class InputError extends Error {}
export const fail = (message) => { throw new InputError(message); };

/** A number in the digits it was written with. In plain arithmetic it acts as the nearest JavaScript number. */
export class Exact {
  constructor(source) { this.source = String(source); }
  valueOf() { return Number(this.source); }
  toString() { return this.source; }
  toJSON() { return JSON.rawJSON ? JSON.rawJSON(this.source) : this.source; }
}
export const isNumber = (v) => typeof v === 'number' || v instanceof Exact;

const MAX_DIGITS = 400; // longer than any real quantity, short enough to print and to add up quickly
/** value = units / 10^scale */
function decimal(v) {
  const [digits, exp = '0'] = String(v).toLowerCase().split('e');
  const [whole, frac = ''] = digits.split('.');
  const scale = frac.length - Number(exp);
  if (Math.abs(scale) > MAX_DIGITS || digits.length > MAX_DIGITS) fail(`The number ${String(v).slice(0, 40)} is out of range`);
  const units = BigInt(whole + frac);
  return scale < 0 ? { units: units * 10n ** BigInt(-scale), scale: 0 } : { units, scale };
}
const align = (...values) => {
  const parts = values.map(decimal);
  const scale = Math.max(...parts.map((p) => p.scale));
  return [scale, ...parts.map((p) => p.units * 10n ** BigInt(scale - p.scale))];
};
function plain(units, scale) {
  const text = String(units < 0n ? -units : units).padStart(scale + 1, '0');
  const at = text.length - scale;
  const frac = text.slice(at).replace(/0+$/, '');
  return (units < 0n ? '-' : '') + text.slice(0, at) + (frac && `.${frac}`);
}

/** A JavaScript number when it holds the value exactly, otherwise Exact. */
export function settle(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) fail(`The number ${String(v).slice(0, 40)} is out of range`);
  if (Number.isInteger(n) && !Number.isSafeInteger(n)) return new Exact(v);
  if (compare(v, n) === 0) return n;
  if (n === 0) fail(`The number ${String(v).slice(0, 40)} is out of range`);
  return new Exact(v);
}
export function compare(a, b) {
  const [, x, y] = align(a, b);
  return x < y ? -1 : x > y ? 1 : 0;
}
export function add(a, b) {
  const [scale, x, y] = align(a, b);
  return settle(plain(x + y, scale));
}
export function subtract(a, b) {
  const [scale, x, y] = align(a, b);
  return settle(plain(x - y, scale));
}
/** v * hundredths / 100 */
export function percentOf(v, hundredths) {
  const { units, scale } = decimal(v);
  return settle(plain(units * BigInt(hundredths), scale + 2));
}
export const floor = (v) => {
  const { units, scale } = decimal(v);
  const by = 10n ** BigInt(scale);
  const q = units / by;
  return settle(String(units < 0n && q * by !== units ? q - 1n : q));
};
export const sum = (values) => values.reduce(add, 0);
export const least = (values) => values.reduce((a, b) => (compare(b, a) < 0 ? b : a));
export const most = (values) => values.reduce((a, b) => (compare(b, a) > 0 ? b : a));

/** Every digit, with thousands separators. */
export function fmt(v) {
  const { units, scale } = decimal(v);
  const [whole, frac] = plain(units, scale).split('.');
  return whole.replace(/\B(?=(\d{3})+$)/g, ',') + (frac ? `.${frac}` : '');
}
export const signed = (v) => (compare(v, 0) > 0 ? '+' : '') + fmt(v);

const TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"|-?\d[\d.eE+-]*|[{}[\],:]|true|false|null/g;
const MAX_DEPTH = 200;
/**
 * JSON.parse that keeps every digit. A number whose text would change comes back as Exact.
 * A repeated key is an error, because JSON.parse would drop the first value in silence.
 */
export function parseJson(source) {
  try { JSON.parse(source); } catch (e) { fail(`Input is not valid JSON: ${e.message}`); }
  // The text is valid from here on, so the reader below only has to follow it.
  const tokens = source.match(TOKEN);
  let at = 0;
  const read = (depth) => {
    if (depth > MAX_DEPTH) fail(`Input is nested deeper than ${MAX_DEPTH} levels`);
    const token = tokens[at++];
    if (token === '[') {
      const out = [];
      while (tokens[at] !== ']') {
        out.push(read(depth + 1));
        if (tokens[at] === ',') at++;
      }
      at++;
      return out;
    }
    if (token === '{') {
      const out = new Map();
      while (tokens[at] !== '}') {
        const key = JSON.parse(tokens[at]);
        if (out.has(key)) fail(`Input has the key "${key}" twice in one object`);
        at += 2;
        out.set(key, read(depth + 1));
        if (tokens[at] === ',') at++;
      }
      at++;
      return Object.fromEntries(out);
    }
    if (/^[-\d]/.test(token)) return String(Number(token)) === token && Number.isSafeInteger(Math.trunc(Number(token)))
      ? Number(token) : new Exact(token);
    return JSON.parse(token);
  };
  return read(0);
}

/** JSON text of a value. Exact numbers keep the digits they were written with. */
export function printJson(v, indent = '') {
  if (v instanceof Exact) return v.source;
  if (typeof v?.toJSON === 'function') return printJson(v.toJSON(), indent);
  if (typeof v === 'bigint') return String(v);
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || (Number.isInteger(v) && !Number.isSafeInteger(v))) unsafe(v, 'The payload');
    return JSON.stringify(v);
  }
  if (v === undefined || typeof v === 'function' || typeof v === 'symbol') fail(`The payload holds a value of type ${typeof v}, which is not JSON`);
  if (typeof v === 'string') return quote(v);
  if (v === null || typeof v === 'boolean') return String(v);
  const deeper = `${indent}  `;
  const [open, close, rows] = Array.isArray(v)
    ? ['[', ']', v.map((x) => printJson(x, deeper))]
    : ['{', '}', Object.entries(v).map(([k, x]) => `${quote(k)}: ${printJson(x, deeper)}`)];
  return rows.length ? `${open}\n${rows.map((r) => deeper + r).join(',\n')}\n${indent}${close}` : open + close;
}
// Escapes that parse back to the same text: control characters, line separators, and
// three backticks in a row, which would end a chat message's code block.
const quote = (s) => escaped(JSON.stringify(s));
const escaped = (json) => json.replace(/[\x7f-\x9f\u2028\u2029]|\p{Surrogate}|`{3,}/gu, (m) =>
  Array.from(m, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`).join(''));
/** JSON given as text, with the same escapes and layout. Undefined when the text is not JSON. */
export function jsonText(source) {
  try { JSON.parse(source); } catch { return undefined; }
  return escaped(source.replace(/\r\n?/g, '\n'));
}

export const unsafe = (v, path) => fail(Number.isFinite(v)
  ? `${path} is ${BigInt(v)}, a whole number JavaScript may already have rounded. Pass a string or a BigInt, or read the JSON with parseJson`
  : `${path} must be a finite number`);
