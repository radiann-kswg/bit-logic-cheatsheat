// 特記しない入力は符号なし8ビット。定数の導出と境界は docs/cases/ を参照。
function unsigned(n, width = 8) {
  if (typeof n !== 'bigint' || BigInt.asUintN(width, n) !== n) throw new RangeError('unsigned width');
  return n;
}

export const div5 = n => (unsigned(n, 4) * 13n) >> 6n;

export function div7(n) {
  const h = (unsigned(n) * 37n) >> 8n;
  return (h + ((n - h) >> 1n)) >> 2n;
}

// 32ビット n の % 7。下位64ビットを残してから 7 を掛ける。
const reciprocal7 = ((1n << 64n) + 6n) / 7n;
export function mod7(n) {
  const low = BigInt.asUintN(64, unsigned(n, 32) * reciprocal7);
  return (low * 7n) >> 64n;
}

export const times5 = n => (unsigned(n) << 2n) + n;
export function pixels(a, b) {
  const sum = unsigned(a) + unsigned(b);
  return { saturated: sum > 255n ? 255n : sum, average: (a | b) - ((a ^ b) >> 1n) };
}

const isolate = x => x & -x;
const clear = x => x & (x - 1n);
export function lowest(x) {
  unsigned(x);
  return { bit: isolate(x), rest: clear(x) };
}

export function pop(x) {
  unsigned(x);
  const pairs = x - ((x >> 1n) & 0x55n);
  const halves = (pairs & 0x33n) + ((pairs >> 2n) & 0x33n);
  return (halves + (halves >> 4n)) & 15n;
}

export function zeros(x) {
  unsigned(x);
  let fill = x;
  for (const step of [1n, 2n, 4n]) fill |= fill >> step;
  return { clz: 8n - pop(fill), ctz: pop((isolate(x) - 1n) & 255n) };
}

export function next(x) {
  if (!unsigned(x)) return null;
  const c = isolate(x), r = x + c;
  return r > 255n ? null : r | (((r ^ x) >> 2n) / c);
}

// 2バイトのどちらかが指定値か。位置マスクには使わない。
export function hasByte(word, target) {
  const z = unsigned(word, 16) ^ (unsigned(target) * 0x0101n);
  return ((z - 0x0101n) & ~z & 0x8080n) !== 0n;
}

export const gray = x => unsigned(x) ^ (x >> 1n);
export function ungray(g) {
  unsigned(g);
  for (const step of [1n, 2n, 4n]) g ^= g >> step;
  return g;
}

export function reverse(x) {
  unsigned(x);
  for (const [step, mask] of [[1n, 0x55n], [2n, 0x33n], [4n, 0x0fn]]) {
    x = ((x & mask) << step) | ((x >> step) & mask);
  }
  return x;
}

// 指定された位置だけ、下から順に読む / 書く。
export function gather(x, mask) {
  unsigned(x);
  unsigned(mask);
  let result = 0n, place = 1n;
  for (; mask; mask = clear(mask)) {
    if (x & isolate(mask)) result |= place;
    place <<= 1n;
  }
  return result;
}

export function scatter(x, mask) {
  unsigned(x);
  unsigned(mask);
  let result = 0n;
  for (; mask; mask = clear(mask)) {
    if (x & 1n) result |= isolate(mask);
    x >>= 1n;
  }
  return result;
}

export const morton = (x, y) => scatter(unsigned(x, 4), 0x55n) | scatter(unsigned(y, 4), 0xaan);
export const split = z => [gather(z, 0x55n), gather(z, 0xaan)];

// 各軸 4 ビット。閉長方形に含まれるキーを、昇順の連続区間 [先頭, 末尾] にまとめる。
export function mortonRanges(x0, y0, x1, y1) {
  const side = 16n, b = 2n;
  for (const v of [x0, y0, x1, y1]) unsigned(v, 4);
  if (x0 > x1 || y0 > y1) throw new RangeError('rectangle');

  const ranges = [];
  function visit(x, y, size, first) {
    if (x0 <= x && x + size - 1n <= x1 && y0 <= y && y + size - 1n <= y1) {
      const last = first + size * size - 1n;
      const prev = ranges.at(-1);
      if (prev && prev[1] + 1n === first) prev[1] = last;
      else ranges.push([first, last]);
      return;
    }
    // 交わる子区画だけを、次の桁対 (j, i) の順にたどる。
    const step = size / b;
    const i0 = x0 > x ? (x0 - x) / step : 0n;
    const j0 = y0 > y ? (y0 - y) / step : 0n;
    for (let j = j0; j < b && y + j * step <= y1; j++) {
      for (let i = i0; i < b && x + i * step <= x1; i++) {
        visit(x + i * step, y + j * step, step, first + (j * b + i) * step * step);
      }
    }
  }
  visit(0n, 0n, side, 0n);
  return ranges;
}

export function rank(x, i) {
  if (typeof i !== 'bigint' || i < 0n || i > 8n) throw new RangeError('end');
  return pop(unsigned(x) & ((1n << i) - 1n));
}
export function select(x, k) {
  if (typeof k !== 'bigint' || k < 0n) throw new RangeError('index');
  unsigned(x);
  while (x && k > 0n) {
    x = clear(x);
    k--;
  }
  return x ? zeros(x).ctz : -1n;
}

export const east = board => (unsigned(board, 64) & 0x7f7f7f7f7f7f7f7fn) << 1n;

// G と P を各ビットでまとめて倍幅化。低い端では範囲内の P を保つ。
export function add(a, b, cin) {
  const local = unsigned(a) ^ unsigned(b);
  let g = a & b, p = local;
  for (const d of [1n, 2n, 4n]) {
    g |= p & (g << d);
    p &= (p << d) | ((1n << d) - 1n);
  }
  const carries = g | (p & -unsigned(cin, 1));
  return local ^ ((carries << 1n) | cin);
}

export function clmul(a, b) {
  unsigned(a);
  unsigned(b);
  let product = 0n;
  for (; b; b >>= 1n) {
    if (b & 1n) product ^= a;
    a <<= 1n;
  }
  return product;
}

// 教材用 CRC。1バイト、MSB先頭、生成多項式 x^3+x+1、初期値と最終XORは0。
export function crc3(message) {
  let p = clmul(message, 8n);
  for (let d = 7n; d >= 0n; d--) {
    if (p & (8n << d)) p ^= 0b1011n << d;
  }
  return p;
}
