// MDXCN graph components made of labels: flow, timeline, tree, tables, invoice, frame.
import { bool, cell, either, list, num, obj, oneOf, str, text, visualOnly } from './schema.js';
import { maxWidth, padEnd, width, wrap } from './text.js';
import { MIN_WIDTH, accent, beside, fail, fmt, hang, indent, pairs, sameLength, spaced, table } from './layout.js';

const title = { title: str };
const align = { align: list(oneOf('left', 'right')) };
const state = oneOf('done', 'now', 'next');

const flow = {
  schema: obj({
    rows: list(obj({ nodes: list(obj({ label: str }, {
      tone: oneOf('accent', 'muted'), stretch: visualOnly(bool),
    })) }, { label: str })),
  }, title),
  render: ({ rows }, c) => spaced(rows.map(({ label, nodes }) => {
    const names = nodes.map((n) => n.label + (n.tone === 'accent' ? ' (now)' : ''));
    const head = label ? wrap(label, c.w) : [];
    const line = names.join(` ${c.g.arrow} `);
    if (!line.includes('\n') && width(line) <= c.w) return [...head, line];
    const pad = ' '.repeat(width(c.g.arrow) + 1);
    return [...head, ...names.flatMap((n, i) => hang(i ? `${c.g.arrow} ` : pad, n, c.w))];
  })),
};

const timeline = {
  schema: obj({ events: list(obj({ label: str }, { date: str, state, note: str })) }, title),
  render: ({ events }, c) => {
    const marks = events.map((e) => (e.state ? c.g[e.state] : c.g.item));
    const mw = maxWidth(marks);
    return pairs(events.map((e, i) =>
      [`${padEnd(marks[i], mw)} ${e.date ?? ''}`.trimEnd(), e.label + (e.note ? `\n${e.note}` : '')]), c.w);
  },
};

const treeNode = obj({ label: str }, { meta: str, accent: bool, children: list({ $ref: '#/$defs/node' }, 0) });
const depthOf = (nodes) => 1 + Math.max(0, ...nodes.map((n) => (n.children?.length ? depthOf(n.children) : 0)));
const tree = {
  schema: { ...obj({ nodes: list({ $ref: '#/$defs/node' }) }, title), $defs: { node: treeNode } },
  render: ({ nodes }, c) => {
    const depth = depthOf(nodes) - 1;
    const step = c.look.charts && [3, 2, 1].find((s) => depth * s <= c.w / 2);
    const name = (n) => accent(n, c) + (n.meta ? `  ${n.meta}` : '');
    // No branch lines, or deeper than half the line even at one column per level: number the outline.
    if (!step) {
      const outline = (list_, path) => list_.flatMap((n, i) => {
        const here = [...path, i + 1];
        return [...wrap(`${here.join('.')} ${name(n)}`, c.w), ...outline(n.children ?? [], here)];
      });
      return outline(nodes, []);
    }
    const cut = (g) => g.slice(0, step);
    const walk = (list_, prefix) => list_.flatMap((n, i) => {
      const last = i === list_.length - 1;
      const next = prefix + (last ? ' '.repeat(step) : cut(c.g.pipe));
      const more = n.children?.length ? cut(c.g.pipe) : '';
      const label = wrap(name(n), c.w - next.length - (more ? step : 0));
      return [
        prefix + cut(last ? c.g.lastBranch : c.g.branch) + label[0],
        ...label.slice(1).map((l) => next + more + l),
        ...walk(n.children ?? [], next),
      ];
    });
    return nodes.flatMap((n) => [...wrap(name(n), c.w), ...walk(n.children ?? [], '')]);
  },
};

const card = obj({ label: str }, { state, note: str });
const board = {
  schema: obj({ columns: list(obj({ title: str, items: list(either(str, card), 0) })) }, title),
  render: ({ columns }, c) => {
    const blocks = columns.map((col) => (w) => [
      ...wrap(`${col.title} (${col.items.length})`, w),
      ...col.items.flatMap((raw) => {
        const item = typeof raw === 'string' ? { label: raw } : raw;
        return hang(`${c.g[item.state ?? 'item']} `, item.label + (item.note ? `\n${item.note}` : ''), w);
      }),
    ]);
    const roomy = c.w >= 60 && (c.w - 3 * (blocks.length - 1)) / blocks.length >= 16;
    return roomy ? beside(blocks, c.w) : spaced(blocks.map((b) => b(c.w)));
  },
};

const spec = {
  schema: obj({ rows: list(obj({ label: str, value: text }, { note: str, accent: bool })) }, title),
  render: ({ rows }, c) => pairs(rows.map((r) => [accent(r, c), String(r.value) + (r.note ? `\n${r.note}` : '')]), c.w),
};

const todo = obj({ label: str }, { done: bool, note: str, children: list({ $ref: '#/$defs/item' }, 0) });
const check = {
  schema: { ...obj({ items: list({ $ref: '#/$defs/item' }) }, title), $defs: { item: todo } },
  render: ({ items }, c) => {
    const depth = depthOf(items) - 1;
    const step = [2, 1].find((s) => depth * s <= c.w / 3);
    const box = (i) => (i.done ? c.g.checked : c.g.unchecked);
    // Too deep to indent: number the levels instead, as in a deep tree.
    const outline = (list_, path) => list_.flatMap((i, n) => {
      const here = [...path, n + 1];
      return [
        ...wrap(`${here.join('.')} ${box(i)} ${i.label}`, c.w),
        ...(i.note ? indent(wrap(i.note, c.w - 2)) : []),
        ...outline(i.children ?? [], here),
      ];
    });
    if (!step) return outline(items, []);
    const walk = (list_, by) => list_.flatMap((i) => [
      ...indent(hang(`${box(i)} `, i.label + (i.note ? `\n${i.note}` : ''), c.w - by), by),
      ...walk(i.children ?? [], by + step),
    ]);
    return walk(items, 0);
  },
};

const diffRow = either(
  obj({ label: str, value: text }, { sign: oneOf('add', 'remove', 'keep'), accent: bool }),
  obj({ before: str, after: str }));
const diff = {
  schema: obj({ rows: list(diffRow) }, { ...title, footer: obj({ label: str, value: text }) }),
  render: ({ rows, footer }, c) => {
    const sw = maxWidth([c.g.add, c.g.remove]);
    const sign = { add: padEnd(c.g.add, sw), remove: padEnd(c.g.remove, sw), keep: ' '.repeat(sw) };
    const lines = rows.flatMap((r) => ('before' in r
      ? [[sign.remove + r.before, ''], [sign.add + r.after, '']]
      : [[sign[r.sign ?? 'keep'] + accent(r, c), String(r.value)]]));
    const valued = lines.filter(([, v]) => v).concat(footer ? [[sign.keep + footer.label, String(footer.value)]] : []);
    // Values share one column when every label and value fits on a line.
    const kw = maxWidth(valued.map(([k]) => k));
    const vw = maxWidth(valued.map(([, v]) => v));
    const inline = kw + 2 + vw <= c.w && !valued.some((p) => p.join('').includes('\n'));
    const draw = ([k, v]) => {
      if (inline && v) return [padEnd(k, kw + 2) + ' '.repeat(vw - width(v)) + v];
      return [...hang(k.slice(0, sw), k.slice(sw), c.w), ...(v ? wrap(v, c.w - 4).map((l) => `    ${l}`) : [])];
    };
    const body = lines.flatMap(draw);
    if (!footer) return body;
    return [...body, c.g.rule.repeat(inline ? kw + 2 + vw : c.w), ...draw(valued.at(-1))];
  },
};

const row = list(cell);
const words = (c) => (v) => (v === true ? c.g.yes : v === false ? c.g.no : v);

const plainTable = {
  schema: obj({ headers: list(text), rows: list(row) }, { ...title, ...align, footer: row }),
  render: ({ headers, rows, footer, align: a }, c) => {
    sameLength(rows, headers.length, (i) => `table.rows[${i}]`);
    if (footer) sameLength([footer], headers.length, () => 'table.footer');
    const say = words(c);
    return table({ headers, sections: [{ rows: rows.map((r) => r.map(say)) }], align: a, footer: footer?.map(say) }, c);
  },
};

const sheet = {
  schema: obj({ headers: list(text), sections: list(obj({ title: str, rows: list(row) })) }, { ...title, ...align }),
  render: ({ headers, sections, align: a }, c) => {
    sections.forEach((s, n) => sameLength(s.rows, headers.length, (i) => `sheet.sections[${n}].rows[${i}]`));
    return table({ headers, align: a, sections: sections.map((s) => ({ ...s, rows: s.rows.map((r) => r.map(words(c))) })) }, c);
  },
};

const grid = (name, values, say) => ({
  schema: obj({ columns: list(text), rows: list(obj({ label: text, values })) }, title),
  render: ({ columns, rows }, c) => {
    sameLength(rows.map((r) => r.values), columns.length, (i) => `${name}.rows[${i}].values`);
    return table({
      headers: ['', ...columns],
      align: ['left', ...columns.map(() => 'right')],
      sections: [{ rows: rows.map((r) => [r.label, ...r.values.map(say(c))]) }],
    }, c);
  },
});
const compare = grid('compare', row, words);
const matrix = grid('matrix', list(num), () => fmt);

const party = obj({ name: str }, { lines: list(str, 0) });
const labelled = list(obj({ label: str, value: text }), 0);
const invoice = {
  schema: obj({
    from: party, to: party,
    items: list(obj({ description: str, amount: text }, { qty: text, rate: text })),
    totals: list(obj({ label: str, value: text })),
  }, { ...title, meta: labelled, note: str }),
  render: ({ from, to, meta = [], items, totals, note }, c) => {
    const who = (label, p) => (w) => [label, ...[p.name, ...(p.lines ?? [])].flatMap((l) => wrap(l, w))];
    const people = [who('From', from), who('Bill to', to)];
    const cols = [['Description', 'description'], ['Qty', 'qty'], ['Rate', 'rate'], ['Amount', 'amount']]
      .filter(([, k]) => items.some((i) => i[k] !== undefined));
    const kv = (rows) => rows.map((r) => [r.label, String(r.value)]);
    return spaced([
      ...(c.w >= 48 ? [beside(people, c.w)] : people.map((p) => p(c.w))),
      pairs(kv(meta), c.w),
      table({
        headers: cols.map(([h]) => h),
        align: cols.map((_, i) => (i ? 'right' : 'left')),
        sections: [{ rows: items.map((i) => cols.map(([, k]) => i[k] ?? '')) }],
      }, c),
      [c.g.rule.repeat(Math.min(c.w, 40)), ...pairs(kv(totals), c.w, { right: true })],
      note ? wrap(note, c.w) : [],
    ]);
  },
};

const frame = {
  keepSpaces: true,
  raw: ['child'], // cleaned when the child is drawn
  schema: obj({}, {
    ...title, text: str, child: obj({ component: str, props: { type: 'object' } }), frame: oneOf('none', 'rule', 'box'),
  }),
  render: ({ text: t, child, frame: wanted = 'none' }, c) => {
    if ((t === undefined) === (child === undefined)) fail('frame needs either text or child');
    // A box takes four columns. When its child needs them, lines above and below take its place.
    let kind = !c.look.charts ? 'none' : wanted === 'box' && child && c.w - 4 < MIN_WIDTH ? 'rule' : wanted;
    const inner = kind === 'box' ? c.w - 4 : c.w;
    const before = c.kept.blocks;
    const lines = child ? c.child(child, inner) : wrap(t, inner);
    if (kind === 'none') return lines;
    // A box would add its border to every line of code that is copied, and a long number would break it.
    if (c.kept.blocks > before || maxWidth(lines) > inner) kind = 'rule';
    const w = Math.min(maxWidth(lines), c.w);
    if (kind === 'rule') return [c.g.rule.repeat(w), ...lines, c.g.rule.repeat(w)];
    const [tl, tr, bl, br, h, v] = c.g.box;
    return [
      tl + h.repeat(w + 2) + tr,
      ...lines.map((l) => `${v} ${padEnd(l, w)} ${v}`),
      bl + h.repeat(w + 2) + br,
    ];
  },
};

export const structure = {
  flow, timeline, tree, board, spec, check, diff, table: plainTable, sheet, compare, matrix, invoice, frame,
};
