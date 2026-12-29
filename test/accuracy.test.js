import { test } from 'node:test';
import assert from 'node:assert/strict';
import { render, renderLines as lines } from '../src/index.js';
import { heatLevel, pct, plotGrid } from '../src/layout.js';
import { shares } from '../src/charts.js';
import { ASCII, THEMES } from '../src/themes.js';
import { fixtures } from './helpers.js';

const count = (s, ch) => s.split(ch).length - 1;

test('percentages never round up to 100 or down to 0', () => {
  assert.deepEqual([0, 0.0001, 0.67, 0.55, 0.9999, 1].map(pct), ['0%', '<0.1%', '67%', '55%', '99.9%', '100%']);
});

test('numbers print exactly', () => {
  const out = lines('slope', { items: [{ label: 'a', from: 0.1, to: 0.3 }, { label: 'b', from: 1234567.891, to: 0 }] }, { width: 60 }).join('\n');
  assert.match(out, /0\.1 → +0\.3 +\+0\.2$/m);
  assert.match(out, /1,234,567\.891 → +0 +-1,234,567\.891/);
});

test('rank bars are in proportion and sorted', () => {
  const out = lines('rank', { items: [{ label: 'a', value: 25 }, { label: 'b', value: 100 }, { label: 'c', value: 50 }, { label: 'd', value: 0 }] }, { width: 47 });
  assert.deepEqual(out.map((l) => l[0]), ['b', 'c', 'a', 'd']);
  assert.deepEqual(out.map((l) => count(l, '█')), [39, 20, 10, 0]);
});

test('meter and waffle fill to the value', () => {
  assert.equal(count(lines('waffle', { value: 0.73 }).join(''), '█'), 73);
  assert.equal(count(lines('waffle', { value: 0.999 }).join(''), '█'), 99);
  assert.equal(count(lines('waffle', { value: 0.73 }, { width: 12, theme: 'playful' }).join(''), '🟩'), 73);
  const m = lines('meter', { value: 0.5 }, { width: 27 })[0];
  assert.deepEqual([count(m, '█'), count(m, '·')], [10, 10]);
});

test('stack shares always fill the bar and keep small parts visible', () => {
  assert.deepEqual(shares([48, 22, 30], 28), [14, 6, 8]);
  assert.deepEqual(shares([999, 1, 0], 10), [9, 1, 0]);
  assert.deepEqual(shares([0, 0], 10), [0, 0]);
  for (let i = 1; i < 60; i++) assert.equal(shares([i, 7, 0.5, 90], 28).reduce((a, b) => a + b), 28);
  const many = { rows: [{ label: 'x', segments: Array.from({ length: 9 }, (_, i) => ({ label: `part${i}`, value: i })) }] };
  const out = lines('stack', many).join('\n');
  for (let i = 0; i < 9; i++) assert.match(out, new RegExp(`part${i} `));
});

test('waterfall reports a result that the steps do not reach', () => {
  assert.doesNotMatch(lines('waterfall', fixtures.waterfall).join(' '), /differs/);
  const items = [{ label: 'a', value: 10 }, { label: 'b', value: -3 }, { label: 'c', value: 8 }];
  assert.match(lines('waterfall', { items }).join(' '), /Steps add up to 7, result differs by \+1/);
  assert.doesNotThrow(() => lines('waterfall', { items: [{ label: 'a', value: 2 }, { label: 'b', value: -5 }, { label: 'c', value: -3 }] }));
});

test('bullet shows a miss before the marker and an overshoot after it', () => {
  for (const w of [12, 28, 60]) for (const theme of ['quiet', 'playful']) {
    const g = THEMES[theme];
    const row = (value, target) => lines('bullet', { items: [{ label: 'x', value, target }] }, { width: w, theme })
      .slice(0, -2).join('\n');
    assert.ok(row(99, 100).includes(g.track + g.target), 'miss');
    assert.ok(row(101, 100).includes(g.target + g.fill), 'overshoot');
    assert.ok(row(5, 5).includes(g.fill + g.target), 'exact');
  }
});

test('Braille plot dots decode back to the data', () => {
  const data = [2, 3, 3, 5, 4, 7, 6, 8, 5, 9, 7, 6];
  const [cols, rows, lo, hi] = [6, 5, 2, 9];
  const { lines: out } = plotGrid(data, { cols, rows, lo, hi }, THEMES.quiet);
  const BITS = [[1, 8], [2, 16], [4, 32], [64, 128]];
  const lit = (x, y) => (out[y >> 2].codePointAt(x >> 1) - 0x2800) & BITS[y % 4][x % 2];
  data.forEach((v, x) => {
    const ys = Array.from({ length: rows * 4 }, (_, y) => y).filter((y) => lit(x, y));
    const y = Math.round(((hi - v) / (hi - lo)) * (rows * 4 - 1));
    assert.ok(ys.includes(y), `point ${x}`);
  });
  const ascii = plotGrid([0, 1], { cols: 2, rows: 2, lo: 0, hi: 1 }, ASCII).lines;
  assert.deepEqual(ascii, [' *', '* ']);
});

test('plot keeps extremes of long series, flat series and all labels', () => {
  const long = Array.from({ length: 1000 }, (_, i) => (i === 500 ? 99 : 1));
  const out = lines('plot', { data: long });
  assert.match(out[0], /^99 .*[^\u2800 ]/);
  assert.ok(lines('plot', { data: [5, 5, 5] }).join('').includes('Low 5, high 5, last 5'));
  assert.ok(lines('plot', { data: [5] }).length > 1);
  const labels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const named = lines('plot', { data: [1, 2, 3, 4, 5], labels }).join('\n');
  labels.forEach((l, i) => assert.match(named, new RegExp(`${l} +${i + 1}`)));
});

test('spark wraps instead of dropping points', () => {
  const data = Array.from({ length: 70 }, (_, i) => i);
  assert.equal(count(lines('spark', { data }).slice(0, 3).join(''), /[▁-█]/), 70);
});

test('heat levels agree with their key', () => {
  assert.deepEqual([0, 1, 3, 4, 6, 7, 9, 10, 12].map((v) => heatLevel(v, 12)), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.match(lines('heatmap', fixtures.heatmap).join('\n'), /· 0 {2}▂ 1-3 {2}▄ 4-6 {2}▆ 7-9\n█ 10-12/);
  assert.match(lines('heatmap', fixtures.heatmap).join('\n'), /^Wed  ▂  ·  ▄  █  ▄  ▂$/m);
  assert.match(lines('activity', { days: [{ date: '2026-06-01', count: 0 }] }).join('\n'), /Total 0/);
});

test('activity puts counts on the right weekday and week', () => {
  const out = lines('activity', { days: [{ date: '2026-06-01', count: 1 }, { date: '2026-06-08', count: 4 }, { date: '2026-06-14', count: 2 }] });
  assert.equal(out.find((l) => l.startsWith('Mon')), 'Mon ▂ █');
  assert.equal(out.find((l) => l.startsWith('Sun')), 'Sun   ▄');
});

test('uptime counts days and leaves unknown ones out of the share', () => {
  const out = render('uptime', { days: 'ok*40 degraded down*2 none*7 ok*47' }, { mode: 'terminal' });
  assert.match(out, /96\.7% up/);
  assert.match(out, /up 87 .*slow 1 .*down 2 .*no data 7/);
});

test('calendar months match the real calendar', () => {
  for (const [year, month] of [[2026, 2], [2028, 2], [2026, 3], [2026, 8], [2026, 11]]) for (const weekStartsOn of [0, 1]) {
    for (const w of [21, 28]) {
      const out = lines('calendar', { year, month, weekStartsOn }, { width: w });
      const cw = w === 28 ? 4 : 3;
      const grid = out.slice(3).map((l) => Array.from({ length: 7 }, (_, i) => Number(l.slice(i * cw, i * cw + cw)) || 0));
      const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
      assert.deepEqual(grid.flat().filter(Boolean), Array.from({ length: last }, (_, i) => i + 1));
      grid.forEach((week) => week.forEach((d, i) => {
        if (d) assert.equal(new Date(Date.UTC(year, month - 1, d)).getUTCDay(), (i + weekStartsOn) % 7);
      }));
    }
  }
});

test('timer and countdown state exact spans and when they were taken', () => {
  assert.match(lines('timer', fixtures.timer).join('\n'), /^2d 5h 12m$/m);
  assert.match(lines('timer', { at: '2026-01-01T02:00+02:00' }, { now: '2026-01-01T00:04:09Z' }).join('\n'), /^4m 9s$/m);
  const c = (now) => lines('countdown', { ...fixtures.countdown, now }).join('\n');
  assert.match(c('2026-12-29T18:00:00Z'), /^2d 6h 0m$/m);
  assert.match(c('2027-01-01T00:00:00Z'), /^until launch: open$/m);
});

test('gantt accepts dates', () => {
  const out = lines('gantt', { progress: '2026-03-10', items: [
    { label: 'a', start: '2026-03-01', end: '2026-03-15', complete: 1 }, { label: 'b', start: '2026-03-15', end: '2026-03-29', complete: 0 }] });
  assert.ok(out.includes('██████████████··············') && out.includes('··············░░░░░░░░░░░░░░'));
  assert.ok(out.includes('Mar 1, 2026 to Mar 15, 2026') && out.includes('Now: Mar 10, 2026'));
});

test('env hides secrets unless told not to', () => {
  const out = (v) => lines('env', { vars: [v] }).join('\n');
  assert.match(out({ name: 'API_KEY', value: 'abc123' }), /\(hidden\)/);
  assert.match(out({ name: 'DB', value: 'postgres://u:pw@host/db' }), /\(hidden\)/);
  assert.match(out({ name: 'API_KEY', value: 'abc123', secret: false }), /abc123/);
  assert.match(out({ name: 'PORT', value: 8080 }), /8080/);
});

test('deep trees keep every node at the narrowest width', () => {
  let node = { label: 'leaf' };
  for (let i = 30; i > 0; i--) node = { label: `n${i}`, children: [node] };
  const out = lines('tree', { nodes: [node] }, { width: 12 }).join('').replace(/\s/g, '');
  for (let i = 1; i <= 30; i++) assert.ok(out.includes(`n${i}`));
  assert.ok(out.includes('leaf'));
});

test('charts print every exact value beside the marks at every width', () => {
  const values = {
    rank: (p) => p.items.map((i) => i.value), funnel: (p) => p.steps.map((i) => i.value),
    slope: (p) => p.items.flatMap((i) => [i.from, i.to]), bullet: (p) => p.items.flatMap((i) => [i.value, i.target]),
    score: (p) => p.items.map((i) => i.value), waterfall: (p) => p.items.map((i) => i.value),
    stack: (p) => p.rows.flatMap((r) => r.segments.map((x) => x.value)), matrix: (p) => p.rows.flatMap((r) => r.values),
    bars: (p) => [...p.from.values, ...p.to.values],
  };
  for (const [slug, get] of Object.entries(values)) for (const w of [12, 16, 20, 28, 40, 72]) {
    const found = lines(slug, fixtures[slug], { width: w }).join('\n').match(/-?\d[\d,.]*/g);
    for (const v of get(fixtures[slug])) {
      const at = found.indexOf(v.toLocaleString('en-US'));
      assert.ok(at >= 0, `${slug} at ${w} lost ${v}`);
      found.splice(at, 1);
    }
  }
});

test('plot leaves room for a wider Braille font in chat and lines labels up in a terminal', () => {
  const chat = lines('plot', fixtures.plot);
  assert.ok(chat.every((l) => !/[\u2801-\u28ff]/.test(l) || l.length <= 2 + 26 * 0.8), 'too wide');
  assert.ok(chat.includes('jan to dec'));
  assert.match(lines('plot', fixtures.plot, { mode: 'terminal' }).join('\n'), /^ {2}jan {10,}dec$/m);
  const some = lines('plot', { data: [1, 2, 3, 4, 5], labels: ['a', 'b', 'c'] });
  assert.ok(some.includes('X axis: a, b, c'));
});
