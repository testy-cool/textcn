// QR codes, versions 1 to 10 in byte mode, after ISO/IEC 18004.
const PER_BLOCK = { L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18], M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26] };
const BLOCKS = { L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4], M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5] };
const LEVEL_BITS = { L: 1, M: 0 };

function rawModules(v) {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const align = Math.floor(v / 7) + 2;
    n -= (25 * align - 10) * align - 55;
    if (v >= 7) n -= 36;
  }
  return n;
}
const dataBytes = (v, level) => Math.floor(rawModules(v) / 8) - PER_BLOCK[level][v - 1] * BLOCKS[level][v - 1];

const multiply = (a, b) => {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((b >>> i) & 1) * a;
  }
  return z & 255;
};
function divisor(degree) {
  const out = new Array(degree).fill(0);
  out[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) out[j] = multiply(out[j], root) ^ (out[j + 1] ?? 0);
    root = multiply(root, 2);
  }
  return out;
}
function remainder(data, by) {
  const out = by.map(() => 0);
  for (const b of data) {
    const factor = b ^ out.shift();
    out.push(0);
    by.forEach((d, i) => { out[i] ^= multiply(d, factor); });
  }
  return out;
}

function codewords(bytes, v, level) {
  const bits = [];
  const put = (value, n) => { for (let i = n - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  const room = dataBytes(v, level) * 8;
  put(4, 4);
  put(bytes.length, v < 10 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, room - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < room; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data = Array.from({ length: bits.length / 8 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));

  const [blocks, ecc] = [BLOCKS[level][v - 1], PER_BLOCK[level][v - 1]];
  const total = Math.floor(rawModules(v) / 8);
  const short = blocks - (total % blocks);
  const length = Math.floor(total / blocks) - ecc;
  const by = divisor(ecc);
  let at = 0;
  const parts = Array.from({ length: blocks }, (_, i) => {
    const d = data.slice(at, at += length + (i < short ? 0 : 1));
    return { d, e: remainder(d, by) };
  });
  const out = [];
  for (let i = 0; i <= length; i++) for (const { d } of parts) if (i < d.length) out.push(d[i]);
  for (let i = 0; i < ecc; i++) for (const { e } of parts) out.push(e[i]);
  return out;
}

const MASKS = [
  (x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];

function penalty(m) {
  const size = m.length;
  let score = 0;
  for (const rows of [m, m.map((_, x) => m.map((r) => r[x]))]) {
    for (const r of rows) {
      const line = r.map(Number).join('');
      for (const run of line.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
      for (const p of ['10111010000', '00001011101']) for (let i = line.indexOf(p); i >= 0; i = line.indexOf(p, i + 1)) score += 40;
    }
  }
  for (let y = 1; y < size; y++) for (let x = 1; x < size; x++) if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) score += 3;
  const dark = m.flat().filter(Boolean).length;
  return score + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
}

/** Rows of booleans, true for a dark module. null when the text needs more than version 10. */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const need = (v) => Math.ceil((4 + (v < 10 ? 8 : 16)) / 8 + bytes.length);
  const fit = (level) => PER_BLOCK.L.findIndex((_, i) => need(i + 1) <= dataBytes(i + 1, level)) + 1;
  const v = fit('L');
  if (!v) return null;
  const level = fit('M') === v ? 'M' : 'L';
  const size = v * 4 + 17;
  const m = Array.from({ length: size }, () => new Array(size).fill(false));
  const fixed = m.map((r) => r.map(() => false));
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = Boolean(on); fixed[y][x] = true; } };

  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      set(cx + dx, cy + dy, d !== 2 && d !== 4);
    }
  }
  if (v > 1) {
    const count = Math.floor(v / 7) + 2;
    const step = Math.ceil((size - 13) / (count * 2 - 2)) * 2;
    const at = [6, ...Array.from({ length: count - 1 }, (_, i) => size - 7 - (count - 2 - i) * step)];
    at.forEach((cy, i) => at.forEach((cx, j) => {
      if ((!i && !j) || (!i && j === count - 1) || (!j && i === count - 1)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
  }
  const format = (mask) => {
    const data = (LEVEL_BITS[level] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;
    const bit = (i) => (bits >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  if (v >= 7) {
    let rem = v;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (v << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const [a, b] = [size - 11 + (i % 3), Math.floor(i / 3)];
      set(a, b, (bits >>> i) & 1);
      set(b, a, (bits >>> i) & 1);
    }
  }
  const stream = codewords(bytes, v, level);
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < size; k++) for (let j = 0; j < 2; j++) {
      const x = right - j;
      const y = ((right + 1) & 2) === 0 ? size - 1 - k : k;
      if (!fixed[y][x] && i < stream.length * 8) { m[y][x] = Boolean((stream[i >>> 3] >>> (7 - (i & 7))) & 1); i++; }
    }
  }
  const flip = (mask) => m.forEach((r, y) => r.forEach((_, x) => { if (!fixed[y][x] && MASKS[mask](x, y) === 0) r[x] = !r[x]; }));
  const scores = MASKS.map((_, mask) => { flip(mask); format(mask); const s = penalty(m); flip(mask); return s; });
  const best = scores.indexOf(Math.min(...scores));
  flip(best);
  format(best);
  return m;
}
