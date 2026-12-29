// The 12 MDXCN content components: callout to faq.
import { bool, either, list, obj, oneOf, str, text } from './schema.js';
import { compactIndent, maxWidth, wrap, wrapCode, wrapCodeBlock } from './text.js';
import { accent, fail, hang, indent, pairs, spaced } from './layout.js';

const title = { title: str };
const state = oneOf('done', 'now', 'next');
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const callout = {
  schema: obj({ body: str }, { ...title, type: oneOf('note', 'tip', 'important', 'warning', 'caution') }),
  render: ({ body }, c) => wrap(body, c.w),
  heading: ({ type = 'note', title: t }) => (t ? `${capital(type)}: ${t}` : capital(type)),
};

const quote = {
  schema: obj({ body: str }, { ...title, by: str, source: str }),
  render: ({ body, by, source }, c) => {
    const who = [by, source].filter(Boolean).join(', ');
    return [...wrap(c.g.open + body + c.g.close, c.w), ...(who ? hang(`${c.g.dash} `, who, c.w) : [])];
  },
};

const steps = {
  schema: obj({ items: list(obj({ label: str }, { body: str, state })) }, title),
  render: ({ items }, c) => {
    const states = items.some((i) => i.state);
    const pad = ' '.repeat(maxWidth([c.g.done, c.g.now, c.g.next]));
    const digits = String(items.length).length;
    return spaced(items.map((i, n) => hang(
      `${states ? `${i.state ? c.g[i.state] : pad} ` : ''}${String(n + 1).padStart(digits)}. `,
      i.label + (i.body ? `\n${i.body}` : ''), c.w)));
  },
};

const terminal = {
  keepSpaces: true,
  schema: obj({ lines: list(str) }, title),
  render: ({ lines }, c) => lines.flatMap((l) => wrapCodeBlock(l, c.w, true)),
};

const KINDS = ['added', 'changed', 'deprecated', 'removed', 'fixed', 'security'];
const changelog = {
  schema: obj({ version: text, items: list(obj({ kind: oneOf(...KINDS), text: str })) }, { ...title, date: str }),
  heading: ({ title: t, version, date }) => [t, [version, date].filter((v) => v !== undefined).join(', ')].filter(Boolean).join('\n'),
  render: ({ items }, c) => spaced(KINDS.map((k) => {
    const mine = items.filter((i) => i.kind === k);
    return mine.length ? [capital(k), ...mine.flatMap((i) => hang(`${c.g.item} `, i.text, c.w))] : [];
  })),
};

const MARK = /\s*(?:\/\/|#|--|;|\/\*|<!--)\s*\((\d+)\)\s*(?:\*\/|-->)?\s*$/;
const annotate = {
  keepSpaces: true,
  schema: obj({ code: str, notes: list(str) }, title),
  render: ({ code, notes }, c) => {
    const seen = new Set();
    const gutter = String(notes.length).length + 3;
    const source = code.replace(/\n+$/, '').split('\n');
    const marks = source.map((l) => Number(l.match(MARK)?.[1] ?? 0));
    const bare = compactIndent(source.map((l, i) => (marks[i] ? l.replace(MARK, '') : l)), c.w - gutter);
    const lines = bare.flatMap((line, at) => {
      const n = marks[at];
      if (n) {
        if (!notes[n - 1]) fail(`annotate.code uses marker (${n}) but there are ${notes.length} note(s)`);
        seen.add(n);
      }
      return wrapCode(line, c.w - gutter)
        .map((l, i) => (n && !i ? `[${n}]`.padEnd(gutter) : l && ' '.repeat(gutter)) + l);
    });
    notes.forEach((_, i) => { if (!seen.has(i + 1)) fail(`annotate.notes[${i}] has no (${i + 1}) marker in the code`); });
    return [...lines, '', ...notes.flatMap((n, i) => hang(`[${i + 1}]`.padEnd(gutter), n, c.w))];
  },
};

const decision = {
  schema: obj(
    { options: list(obj({ label: str }, { why: str, state: oneOf('chosen', 'rejected', 'option') })) },
    { ...title, status: str, date: str, note: str }),
  render: ({ options, status, date, note }, c) => spaced([
    status || date ? wrap([status, date].filter(Boolean).join(', '), c.w) : [],
    options.flatMap((o) => hang(`${c.g[o.state ?? 'option']} `, o.label + (o.why ? `\n${o.why}` : ''), c.w)),
    note ? wrap(note, c.w) : [],
  ]),
};

const chat = {
  schema: obj({ messages: list(obj({ who: str, text: str }, { aside: bool })) }, title),
  render: ({ messages }, c) => {
    const turns = [];
    for (const m of messages) {
      const said = m.aside ? `(${m.text})` : m.text;
      if (turns.at(-1)?.[0] === m.who) turns.at(-1)[1] += `\n${said}`;
      else turns.push([m.who, said]);
    }
    return pairs(turns, c.w);
  },
};

const SECRET_NAME = /(SECRET|TOKEN|PASSW|PRIVATE|CREDENTIAL|API_?KEY|_KEY$|^KEY$)/i;
const SECRET_URL = /:\/\/[^/\s@]*:[^/\s@]+@/;
const env = {
  schema: obj({ vars: list(obj({ name: str }, { value: text, description: str, required: bool, secret: bool })) }, title),
  render: ({ vars }, c) => spaced(vars.map((v) => {
    const value = String(v.value ?? '');
    const hide = v.secret ?? (SECRET_NAME.test(v.name) || SECRET_URL.test(value));
    return [
      ...wrap(v.name + (v.required ? ' (required)' : ''), c.w),
      ...indent([
        ...wrap(!value ? '(empty)' : hide ? '(hidden)' : value, c.w - 2),
        ...(v.description ? wrap(v.description, c.w - 2) : []),
      ]),
    ];
  })),
};

// JSON.stringify leaves these control characters and line separators as they are.
const printJson = (v) => JSON.stringify(v, null, 2)
  .replace(/[\x7f-\x9f\u2028\u2029]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`);
const payload = either(str, { type: ['object', 'array'] });
const endpoint = {
  keepSpaces: true,
  raw: ['request', 'response'],
  schema: obj({ method: str, path: str }, {
    ...title, description: str, request: payload, response: payload,
    params: list(obj({ name: str }, { type: str, description: str, required: bool })),
  }),
  render: ({ method, path, description, params = [], request, response }, c) => {
    const code = (label, v) => (v === undefined ? []
      : [label, ...indent(wrapCodeBlock(typeof v === 'string' ? v : printJson(v), c.w - 2))]);
    return spaced([
      [...wrap(`${method} ${path}`, c.w), ...(description ? wrap(description, c.w) : [])],
      params.flatMap((p) => [
        ...wrap(p.name + (p.type ? `: ${p.type}` : '') + (p.required ? ' (required)' : ''), c.w),
        ...(p.description ? indent(wrap(p.description, c.w - 2)) : []),
      ]),
      code('Request', request),
      code('Response', response),
    ]);
  },
};

const keys = {
  schema: obj({ items: list(obj({ keys: either(str, list(str)), label: str }, { accent: bool })) }, title),
  render: ({ items }, c) => pairs(items.map((i) =>
    [accent({ ...i, label: [i.keys].flat().join('+') }, c), i.label]), c.w),
};

const faq = {
  schema: obj({ items: list(obj({ question: str, answer: str }, { accent: bool })) }, title),
  render: ({ items }, c) => spaced(items.map((i) => [
    ...wrap(accent({ ...i, label: i.question }, c), c.w), ...indent(wrap(i.answer, c.w - 2))])),
};

export const content = {
  callout, quote, steps, terminal, changelog, annotate, decision, chat, env, endpoint, keys, faq,
};
