import test from 'node:test';
import assert from 'node:assert/strict';
import * as bit from '../examples/bits.mjs';
import { lampOrders } from '../examples/lamps.mjs';

const binary = x => x.toString(2).padStart(8, '0');
const weight = x => BigInt(binary(x).replaceAll('0', '').length);

test('01–02 ÷5 は乗数の幅を変えて全数検査、÷7 は補正つきを全数と反例で照合', () => {
  for (let k = 0n; k <= 6n; k++) {
    const scale = 2n ** k, multiplier = (scale + 4n) / 5n;
    let ok = true;
    for (let n = 0n; n < 16n; n++) if (n * multiplier / scale !== n / 5n) ok = false;
    assert.equal(ok, k === 6n);
  }
  for (let n = 0n; n < 16n; n++) {
    assert.equal(bit.div5(n), n / 5n);
    const second = (13n * n & 63n) * 5n;
    assert.equal(second >> 6n, n % 5n);
    assert.ok(second < 512n);
    const p = (13n * n).toString(2).padStart(8, '0');
    assert.equal(p.length, 8);
    if (n >= 4n && n <= 7n) {
      assert.equal(p.slice(0, 2) + '│' + p.slice(2), ['00│110100', '01│000001', '01│001110', '01│011011'][Number(n - 4n)]);
    }
    if (n === 7n) assert.equal(binary(second), '10000111');
    if (n === 14n) assert.equal(second, 270n);
    assert.equal(BigInt('0b' + p.slice(0, 2)), n / 5n);
    assert.equal(BigInt('0b' + p.slice(2)), 13n * n % 64n);
    assert.equal(n * 7n / 64n, n / 10n);
  }
  assert.equal((11n * 7n % 64n) * 10n / 64n, 2n);
  assert.equal(11n % 10n, 1n);
  for (const [scale, x, first] of [[64n, 13n, 64n], [32n, 7n, 14n]]) {
    for (let n = 0n; n < first; n++) assert.equal(n * x / scale, n / 5n);
    assert.notEqual(first * x / scale, first / 5n);
  }
  for (let n = 0n; n < 256n; n++) assert.equal(bit.div7(n), n / 7n);
  assert.notEqual(209n * 147n / 1024n, 209n / 7n);
  assert.throws(() => bit.div5(16n), RangeError);
  assert.throws(() => bit.div7(-1n), RangeError);
});

function* samples(width) {
  const limit = 1n << width;
  for (let x = 1n; x <= limit; x *= 2n) {
    for (const pivot of [x, x - x % 7n]) {
      for (const n of [pivot - 1n, pivot, pivot + 1n]) if (n >= 0n && n < limit) yield n;
    }
  }
  let state = 52n;
  for (let i = 0; i < 4096; i++) {
    state = (state * 6364136223846793005n + 1442695040888963407n) % limit;
    yield state;
  }
}

test('03 直接余りは16ビット全域と32ビットの端・境界・固定乱数で比較', () => {
  for (let n = 0n; n < 65536n; n++) assert.equal(bit.mod7(n), n % 7n);
  for (const n of samples(32n)) assert.equal(bit.mod7(n), n % 7n);
  assert.throws(() => bit.mod7(1n << 32n), RangeError);
});

test('04–05 シフト加算、飽和、切り上げ平均', () => {
  for (let a = 0n; a < 256n; a++) {
    assert.equal(bit.times5(a), a * 5n);
    for (let b = 0n; b < 256n; b++) {
      const { saturated, average } = bit.pixels(a, b);
      assert.equal(saturated, a + b < 256n ? a + b : 255n);
      assert.equal(average, (a + b + 1n) / 2n);
    }
  }
});

test('06–09,15 全語で走査・総当たりと照合。rank は半開、select は0始まり', () => {
  for (let x = 0n; x < 256n; x++) {
    const s = binary(x), fromLow = [...s].reverse();
    const positions = fromLow.flatMap((c, i) => c === '1' ? [BigInt(i)] : []);
    const first = positions.length ? 2n ** positions[0] : 0n;
    assert.deepEqual(bit.lowest(x), { bit: first, rest: x - first });
    assert.deepEqual(bit.zeros(x), {
      clz: BigInt(s.match(/^0*/)[0].length), ctz: BigInt(s.match(/0*$/)[0].length),
    });
    assert.equal(bit.pop(x), weight(x));
    let n = x + 1n;
    while (n < 256n && weight(n) !== weight(x)) n++;
    assert.equal(bit.next(x), n === 256n ? null : n);
    for (let i = 0n; i <= 8n; i++) {
      assert.equal(bit.rank(x, i), BigInt(positions.filter(p => p < i).length));
      assert.equal(bit.select(x, i), positions[i] ?? -1n);
    }
  }
  assert.throws(() => bit.rank(3n, 9n), RangeError);
  assert.throws(() => bit.select(3n, -1n), RangeError);
});

test('10 全16ビット語 × 全区切り文字をバイト比較と照合', () => {
  for (let word = 0n; word < 65536n; word++) {
    const low = word % 256n, high = word / 256n;
    for (let c = 0n; c < 256n; c++) {
      assert.equal(bit.hasByte(word, c), c === low || c === high);
    }
  }
  assert.equal((0x0100n - 0x0101n) & ~0x0100n & 0x8080n, 0x8080n);
});

test('08 + 11　6 灯の同じ集合を数値順と最小切替順で巡る', () => {
  const all = Array.from({ length: 64 }, (_, i) => BigInt(i));
  let codes = [''];
  for (let i = 0; i < 6; i++) {
    codes = [...codes.map(c => '0' + c), ...[...codes].reverse().map(c => '1' + c)];
  }
  for (let k = 0n; k <= 6n; k++) {
    const { numeric, reflected } = lampOrders(k);
    const expected = all.filter(x => weight(x) === k);
    assert.deepEqual(numeric, expected);
    assert.deepEqual(reflected, codes.map(s => BigInt('0b' + s)).filter(x => weight(x) === k));
    assert.equal(new Set(reflected).size, expected.length);
    assert.deepEqual(new Set(reflected), new Set(expected));
    if (k === 0n || k === 6n) {
      assert.equal(reflected.length, 1);
      continue;
    }
    reflected.forEach((x, i) => assert.equal(weight(x ^ reflected[(i + 1) % reflected.length]), 2n));
  }
  const { numeric, reflected } = lampOrders(3n);
  assert.equal(numeric.length, 20);
  const flips = numeric.slice(1).map((x, i) => weight(x ^ numeric[i]));
  assert.deepEqual([2n, 4n, 6n].map(d => flips.filter(n => n === d).length), [14, 4, 1]);
  assert.deepEqual(numeric.slice(3, 5), [0b001110n, 0b010011n]);
  assert.deepEqual(numeric.slice(9, 11), [0b011100n, 0b100011n]);
  assert.deepEqual([reflected.at(-1), reflected[0]], [0b100011n, 0b000111n]);
  for (const bad of [-1n, 7n, 3]) assert.throws(() => lampOrders(bad), RangeError);
});

test('11–13 Gray は反射表・閉路、Morton は座標、反転は文字列で照合', () => {
  let codes = [''];
  for (let i = 0; i < 8; i++) codes = [
    ...codes.map(c => '0' + c), ...[...codes].reverse().map(c => '1' + c),
  ];
  for (let x = 0n; x < 256n; x++) {
    assert.equal(binary(bit.gray(x)), codes[x]);
    assert.equal(bit.ungray(bit.gray(x)), x);
    assert.equal(weight(bit.gray(x) ^ bit.gray((x + 1n) % 256n)), 1n);
    assert.equal(binary(bit.reverse(x)), [...binary(x)].reverse().join(''));
  }
  for (let x = 0n; x < 16n; x++) for (let y = 0n; y < 16n; y++) {
    const z = bit.morton(x, y);
    let s = '';
    for (let i = 4; i < 8; i++) s += binary(y)[i] + binary(x)[i];
    assert.equal(binary(z), s);
    assert.deepEqual(bit.split(z), [x, y]);
  }
});

test('12 Morton の区間を図9と 16×16 格子の全長方形で照合', () => {
  // 原図は最下位が y なので、座標を交換する。
  assert.deepEqual(bit.split(58n), [4n, 7n]);
  assert.deepEqual(bit.mortonRanges(5n, 3n, 10n, 5n),
    [[27n, 27n], [30n, 31n], [49n, 49n], [51n, 55n],
     [74n, 75n], [78n, 78n], [96n, 100n], [102n, 102n]]);

  const points = Array.from({ length: 256 }, (_, z) => bit.split(BigInt(z)));
  function check(x0, y0, x1, y1) {
    const hits = points.map(([x, y]) => x0 <= x && x <= x1 && y0 <= y && y <= y1);
    const expected = [];
    for (let z = 0; z < hits.length; z++) {
      if (!hits[z]) continue;
      const first = z;
      while (hits[z + 1]) z++;
      expected.push([BigInt(first), BigInt(z)]);
    }
    assert.deepEqual(bit.mortonRanges(x0, y0, x1, y1), expected);
  }
  const ends = Array.from({ length: 16 }, (_, i) => BigInt(i));
  for (const x0 of ends) for (const x1 of ends) if (x0 <= x1) {
    for (const y0 of ends) for (const y1 of ends) if (y0 <= y1) check(x0, y0, x1, y1);
  }
});

test('14 全マスク、全入力で抽出と配置を照合', () => {
  for (let mask = 0n; mask < 256n; mask++) for (let x = 0n; x < 256n; x++) {
    const expected = [...binary(x)].filter((_, i) => binary(mask)[i] === '1').join('');
    const g = bit.gather(x, mask);
    assert.equal(g, BigInt('0b0' + expected));
    assert.equal(bit.scatter(g, mask), x & mask);
    assert.equal(bit.gather(bit.scatter(x, mask), mask), x % (2n ** weight(mask)));
  }
});

test('16 全単独マスと64ビット境界・固定乱数で東への移動を照合', () => {
  for (const board of samples(64n)) {
    let expected = 0n;
    for (let i = 0n; i < 64n; i++) {
      if (i % 8n < 7n && board / (2n ** i) % 2n) expected += 2n ** (i + 1n);
    }
    assert.equal(bit.east(board), expected);
  }
});

test('17–18 プレフィックス和と多項式積を全入力で独立に計算', () => {
  for (let a = 0n; a < 256n; a++) for (let b = 0n; b < 256n; b++) {
    for (const c of [0n, 1n]) assert.equal(bit.add(a, b, c), a + b + c);
    const parity = Array(15).fill(false);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      if (binary(a)[7-i] === '1' && binary(b)[7-j] === '1') parity[i+j] = !parity[i+j];
    }
    assert.equal(bit.clmul(a, b), parity.reduceRight((s, p) => s * 2n + BigInt(p), 0n));
  }
  assert.throws(() => bit.add(0n, 0n, 2n), RangeError);
});

test('18 CRC は直列の3段レジスタで照合', () => {
  for (let a = 0n; a < 256n; a++) {
    let state = 0n;
    for (const digit of binary(a)) {
      const feedback = (state >> 2n) ^ BigInt(digit);
      state = (state * 2n % 8n) ^ (feedback ? 3n : 0n);
    }
    assert.equal(bit.crc3(a), state);
  }
});

test('入力検査 全関数が幅の外・負・BigInt 以外を RangeError にする', () => {
  // 関数ごとに、正しい引数と、1 つだけ壊した引数の組を並べる
  const bad = {
    div5: [[16n], [-1n], [3], [null]], div7: [[256n], [-1n], [3]], mod7: [[1n << 32n], [-1n], [3]], times5: [[256n], [3]],
    pixels: [[256n, 0n], [0n, 256n], [0n, 3]], lowest: [[256n], [3]], pop: [[256n], [3]], zeros: [[256n], [3]],
    next: [[256n], [3]], hasByte: [[1n << 16n, 0n], [0n, 256n], [0n, 3]], gray: [[256n], [-1n], [3]], ungray: [[256n], [3]],
    reverse: [[256n], [3]], gather: [[256n, 1n], [1n, 256n], [1n, 3]], scatter: [[256n, 1n], [1n, 256n], [3, 1n]],
    morton: [[16n, 0n], [0n, 16n], [0n, 3]], split: [[256n], [-1n], [3]],
    mortonRanges: [[-1n, 0n, 0n, 0n], [0n, 0, 1n, 1n], [0n, 0n, 16n, 0n], [0n, 0n, 0n, 16n],
                   [1n, 0n, 0n, 0n], [0n, 1n, 0n, 0n]],
    rank: [[256n, 0n], [0n, 9n], [0n, -1n], [0n, 3], [3, 0n]], select: [[256n, 0n], [0n, -1n], [0n, 3], [3, 0n]],
    east: [[1n << 64n], [-1n], [3]], add: [[256n, 0n, 0n], [0n, 256n, 0n], [0n, 0n, 2n], [0n, 0n, 1]],
    clmul: [[256n, 1n], [1n, 256n], [3, 1n]], crc3: [[256n], [-1n], [3]],
  };
  assert.deepEqual(Object.keys(bad).sort(), Object.keys(bit).sort());
  for (const [name, list] of Object.entries(bad)) for (const args of list) assert.throws(() => bit[name](...args), RangeError, `${name}(${args.map(String)})`);
});
