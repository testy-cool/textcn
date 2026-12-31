// Markdown, such as the reply of an AI, as plain text: words, headings in capitals and bullets. No signs, lines or boxes.
// Covers what replies use, not all of CommonMark.
import { clean, width } from './text.js';

// ---- Blocks

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^`]*)$/;
const HEADING = /^ {0,3}(#{1,6})(?:\s+(.*?))?(?:\s+#+)?\s*$/;
const RULE = /^ {0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/;
const ITEM = /^( *)([-*+]|\d{1,9}[.)])( +|$)(.*)$/;
const QUOTE = /^ {0,3}> ?/;
const DELIMITER = /^ *\|? *:?-+:? *(?:\| *:?-+:? *)*\|? *$/;
const DEFINITION = /^ {0,3}\[([^\]^][^\]]*)\]:\s+<?([^\s>]+)>?(?:\s+["'(].*)?$/;
const BOLD_LINE = /^(?:\*\*|__)(?!\s)((?:(?!\*\*|__).)+?):?(?:\*\*|__):?\s*$/;

/** Leading tabs as four spaces. The rest of the line may be code. */
const expand = (l) => l.replace(/^[ \t]+/, (s) => s.replace(/\t/g, '    '));
const indentOf = (l) => /^ */.exec(expand(l))[0].length;
const blank = (l) => !l.trim();
/** Without its first n columns of indentation. */
function dedent(line, n) {
  let l = line;
  for (let left = n; left > 0; left--) {
    if (l[0] === '\t') l = `    ${l.slice(1)}`;
    if (l[0] !== ' ') break;
    l = l.slice(1);
  }
  return l;
}

/** Cells of a table row. A pipe that is escaped or inside code does not end one. */
function cells(line) {
  const out = [''];
  const row = line.trim().replace(/^\|/, '');
  for (const [part] of row.matchAll(/\\[^]|(`+)(?!`)(?:(?!\1)[^]|(?<=`)`)*?[^`]\1(?!`)|[^]/g)) {
    if (part === '|') out.push('');
    else out[out.length - 1] += part === '\\|' ? '|' : part.replaceAll('\\|', '|');
  }
  if (out.length > 1 && blank(out.at(-1))) out.pop();
  return out.map((s) => s.trim());
}
const isTable = (lines, i) => lines[i].includes('|') && i + 1 < lines.length && lines[i + 1].includes('-')
  && DELIMITER.test(lines[i + 1]) && cells(lines[i]).length === cells(lines[i + 1]).length;

/** Whether the line starts something else, so that a paragraph ends before it. */
const interrupts = (lines, i) => {
  const l = expand(lines[i]);
  const item = ITEM.exec(l);
  return FENCE.test(l) || HEADING.test(l) || RULE.test(l) || QUOTE.test(l) || isTable(lines, i)
    || Boolean(item && item[1].length < 4 && item[4] && (/^\D|^1[.)]/.test(item[2])));
};

const ENDS = /[.!?:;…。！？][)\]"'”’*_`]*$/;
/**
 * A paragraph. In a text that was wrapped to a width, a line ends where the next word had no room, and those line
 * breaks go. The others were meant: after a short line, and after each sentence when the text is not wrapped.
 */
function join(lines) {
  const longest = Math.max(...lines.map((l) => l.trimEnd().length));
  const short = (n) => lines[n].trimEnd().length + 1 + lines[n + 1].trimStart().split(' ')[0].length <= longest;
  const wrapped = lines.slice(0, -1).some((l, n) => !short(n) && !ENDS.test(l.trimEnd()));
  return lines.map((l, n) => {
    if (n === lines.length - 1) return l.trim();
    const hard = / {2,}$|\\$/.test(l);
    return l.replace(/\s+$|\\$/, '').trimStart() + (hard || short(n) || (!wrapped && ENDS.test(l.trimEnd())) ? '\n' : ' ');
  }).join('');
}

function parse(lines, defs) {
  const out = [];
  for (let i = 0; i < lines.length;) {
    const line = expand(lines[i]);
    let m;
    if (blank(line)) i++;
    else if (/^ {0,3}<!--/.test(line)) {
      while (i < lines.length && !lines[i].includes('-->')) i++;
      const rest = (lines[i] ?? '').replace(/^.*?-->/, '');
      if (blank(rest)) i++;
      else lines = [...lines.slice(0, i), rest, ...lines.slice(i + 1)];
    } else if ((m = FENCE.exec(line))) {
      const by = indentOf(line);
      const end = new RegExp(`^ {0,3}${m[1][0]}{${m[1].length},}\\s*$`);
      const code = [];
      for (i++; i < lines.length && !end.test(expand(lines[i])); i++) code.push(dedent(lines[i], by));
      i++;
      if (code.some((l) => !blank(l))) out.push({ type: 'code', lines: code });
    } else if (indentOf(line) >= 4) {
      const code = [];
      for (; i < lines.length && (blank(lines[i]) || indentOf(lines[i]) >= 4); i++) code.push(dedent(lines[i], 4));
      while (blank(code.at(-1))) code.pop();
      out.push({ type: 'code', lines: code });
    } else if ((m = HEADING.exec(line))) {
      if (m[2]) out.push({ type: 'heading', level: m[1].length, text: m[2] });
      i++;
    } else if (RULE.test(line)) {
      out.push({ type: 'rule' });
      i++;
    } else if (QUOTE.test(line)) {
      const inner = [];
      for (; i < lines.length && !blank(lines[i]) && (QUOTE.test(lines[i]) || !interrupts(lines, i)); i++) inner.push(lines[i].replace(QUOTE, ''));
      const alert = /^\[!(\w+)\]\s*(.*)$/.exec(inner[0].trim());
      out.push(alert ? { type: 'alert', kind: alert[1], blocks: parse([alert[2], ...inner.slice(1)], defs) } : { type: 'quote', blocks: parse(inner, defs) });
    } else if (isTable(lines, i)) {
      const head = cells(lines[i]);
      const align = cells(lines[i + 1]).map((s) => (/^-+:$/.test(s) ? 'right' : 'left'));
      const rows = [];
      for (i += 2; i < lines.length && !blank(lines[i]) && (lines[i].includes('|') || !interrupts(lines, i)); i++) rows.push(cells(lines[i]));
      out.push({ type: 'table', head, align, rows });
    } else if ((m = ITEM.exec(line))) {
      const ordered = /\d/.test(m[2]);
      const kind = m[2].at(-1);
      const from = m[1].length;
      const items = [];
      let loose = false;
      while (i < lines.length && (m = ITEM.exec(expand(lines[i]))) && m[2].at(-1) === kind && m[1].length <= from + 1 && !RULE.test(lines[i])) {
        const lead = m[1].length;
        const inside = lead + m[2].length + (m[3].length > 4 || !m[4] ? 1 : m[3].length);
        const own = [dedent(expand(lines[i]), lead).slice(m[2].length).replace(m[3].length > 4 ? /^ / : /^ */, '')];
        let gap = false;
        for (i++; i < lines.length; i++) {
          if (blank(lines[i])) { gap = true; own.push(''); continue; }
          // Replies often indent by two where Markdown asks for three.
          const deeper = indentOf(lines[i]) >= Math.min(inside, lead + 2);
          if (!deeper && (gap || ITEM.test(expand(lines[i])) || interrupts(lines, i))) break;
          if (gap && deeper && !ITEM.test(expand(lines[i]))) loose = true;
          gap = false;
          own.push(dedent(lines[i], inside));
        }
        if (gap && i < lines.length && ITEM.exec(expand(lines[i]))?.[1].length === lead) loose = true;
        const task = /^\[([ xX])\]\s+/.exec(own[0]);
        if (task) own[0] = own[0].slice(task[0].length);
        items.push({ number: parseInt(m[2], 10), ...(task ? { done: task[1] !== ' ' } : {}), blocks: parse(own, defs) });
      }
      out.push({ type: 'list', ordered, loose, items });
    } else if ((m = DEFINITION.exec(line))) {
      defs.set(m[1].toLowerCase(), m[2]);
      i++;
    } else {
      const text = [];
      let level = 0;
      for (; i < lines.length && !blank(lines[i]) && !(text.length && interrupts(lines, i) && !/^ {0,3}-+\s*$/.test(lines[i])); i++) {
        const under = text.length && /^ {0,3}(?:(=+)|-+)\s*$/.exec(lines[i]);
        if (under) { level = under[1] ? 1 : 2; i++; break; }
        text.push(lines[i].trimStart());
      }
      // A line that is all bold is how many replies write a heading.
      const bold = !level && BOLD_LINE.exec(text[0]);
      if (level) out.push({ type: 'heading', level, text: join(text) });
      else if (bold && !/[.!?…]$/.test(bold[1]) && width(bold[1]) <= 60) {
        out.push({ type: 'heading', level: 7, text: bold[1] });
        if (text.length > 1) out.push({ type: 'text', text: join(text.slice(1)) });
      } else out.push({ type: 'text', text: join(text) });
    }
  }
  return out;
}

// ---- Inline

// Two characters that Unicode reserves for use inside a program. They hold the place of text that must not change.
const HELD = /\ufdd0(\d+)\ufdd1/g;
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
const TAG = /<\/?(?:b|strong|i|em|u|kbd|code|p|div|span|details|summary|center|small)(?:\s[^<>]*)?>/gi;
const LINK = /(!?)\[((?:[^[\]]|\[[^[\]]*\])*)\]\(\s*<?((?:[^\s()<>]|\([^\s()]*\))*)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
const bare = (url) => url.replace(/^(?:https?:\/\/(?:www\.)?|mailto:)/, '').replace(/\/$/, '');

/** Text without its Markdown signs. */
function inline(text, defs) {
  const held = [];
  const hold = (s) => `\ufdd0${held.push(s) - 1}\ufdd1`;
  const back = (s) => { let t = s; while (/\ufdd0/.test(t)) t = t.replace(HELD, (_, n) => held[n]); return t; };
  const link = (label, url) => {
    const said = back(label).trim();
    if (!said || said === url || bare(said) === bare(url)) return hold(said.length > url.length ? said : url);
    if (url.startsWith('#') || !url) return label;
    if (!/^(?:https?|ftp|mailto|tel):/i.test(url)) return said.endsWith(url.replace(/^\.\//, '')) ? label : `${label} (${hold(url)})`;
    return `${label} (${hold(url)})`;
  };
  const out = text.replace(/[\ufdd0\ufdd1]/g, '').replace(/\t/g, ' ')
    .replace(/(?<!`)(`+)(?!`)([^]*?[^`])\1(?!`)/g, (_, ticks, code) => {
      const s = code.replace(/\s*\n\s*/g, ' ').replace(/^ (.*[^ ].*) $/, '$1');
      return hold(s);
    })
    .replace(/\\([!-/:-@[-`{-~])/g, (_, ch) => hold(ch))
    .replace(/<!--[^]*?-->/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<((?:https?|mailto):[^\s<>]+)>/g, (_, url) => hold(url))
    .replace(LINK, (_, image, label, url) => link(image && !label ? 'Image' : label, url))
    .replace(/\[([^[\]]+)\](?:\[([^[\]]*)\])?/g, (all, label, ref) => {
      const url = defs.get((ref || label).toLowerCase());
      return url ? link(label, url) : all;
    })
    .replace(/https?:\/\/[^\s<>\ufdd0]+/g, (url) => hold(url))
    .replace(TAG, '')
    .replace(/(?<![*\/\d])\*{3}(?=[^\s*])([^]*?[^\s*])\*{3}(?!\*)/g, '$1')
    .replace(/(?<![\/\d])\*\*(?=[^\s*\/])([^]*?\S)\*\*(?!\/)/g, '$1')
    .replace(/(?<![\p{L}\p{N}_/])__(?=[^\s_])([^]*?[^\s_])__(?!\.?[\p{L}\p{N}_])/gu, '$1')
    .replace(/(?<=^|[\s([{"'“‘—–|-])\*(?=[^\s*])([^*]*?[^\s*])\*(?=$|[\s.,:;!?)\]}"'”’—–|-])/g, '$1')
    .replace(/(?<=^|[\s([{"'“‘—–|-])_(?=[^\s_])([^_]*?[^\s_])_(?=$|[\s.,:;!?)\]}"'”’—–|-])/g, '$1')
    .replace(/&(#39|\w+);/g, (all, name) => ENTITY[name] ?? all)
    .replace(/&#(x[\da-f]{1,6}|\d{1,7});/gi, (all, n) => {
      const code = Number(/^x/i.test(n) ? `0${n}` : n);
      return code >= 32 && code < 0x110000 && !(code >= 127 && code < 160) ? String.fromCodePoint(code) : all;
    });
  return back(out);
}

/** Markdown as plain text. */
export function plain(markdown) {
  const defs = new Map();
  const say = (s) => inline(s, defs);
  const line = (s) => say(s ?? '').replace(/\s*\n\s*/g, ' ');
  const inside = (lines, by) => lines.map((l, i) => (i && l ? ' '.repeat(by) + l : l));
  const row = (cells, head) => {
    const [first, ...rest] = cells.map(line);
    const facts = rest.map((v, i) => (head ? `${line(head[i + 1])} ${v}`.trim() : v)).filter(Boolean).join(', ');
    return first && facts ? `${first}: ${facts}` : first || facts;
  };
  const item = (list, it, n) => {
    const mark = list.ordered ? `${list.items[0].number + n}. ` : it.done === undefined ? '• ' : it.done ? '[x] ' : '[ ] ';
    const [first = '', ...rest] = inside(['', ...flow(it.blocks, true)], mark.length).slice(1);
    return [mark + first.trimStart(), ...rest];
  };
  const draw = (b) => {
    if (b.type === 'code') return b.lines;
    if (b.type === 'rule') return [];
    if (b.type === 'quote') return flow(b.blocks);
    if (b.type === 'alert') return flow([{ type: 'text', text: `${b.kind[0]}${b.kind.slice(1).toLowerCase()}:` }, ...b.blocks], true);
    if (b.type === 'list') return b.items.flatMap((it, n) => item(b, it, n));
    if (b.type === 'table') {
      const wide = b.head.length > 2;
      return [...(wide ? [] : [row(b.head)]), ...b.rows.map((r) => `• ${row(r, wide && b.head)}`)].filter(Boolean);
    }
    // Capitals would change the name of a file or a command.
    if (b.type === 'heading') return [/`|\w[./_]\w/.test(b.text) ? line(b.text) : line(b.text).toUpperCase()];
    return say(b.text).split('\n');
  };
  function flow(blocks, tight = false) {
    let heading = false;
    return blocks.flatMap((b, i) => {
      const lines = draw(b);
      const gap = i && lines.length && !heading && !tight ? [''] : [];
      heading = b.type === 'heading';
      return [...gap, ...lines];
    });
  }
  return flow(parse(clean(markdown, '\t').split('\n'), defs)).join('\n').replace(/^\n+/, '').trimEnd();
}
