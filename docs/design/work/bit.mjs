// README の図（3 枚）。node docs/design/work/build.mjs bit で書き出す。
// 図に書く値と例は examples/bits.mjs を実行して作り、言い切る文は assert で確かめる
import assert from 'node:assert/strict';
import * as bit from '../../../examples/bits.mjs';
import { MONO, INK, SUB, PANEL, RULE, serifH, note, small, col, row, card, page } from './lib.mjs';

const mono = (s, fs = 15, color = INK, weight = 400) => `<span style="font-family: ${MONO}; font-size: ${fs}px; color: ${color}; font-weight: ${weight}; white-space: nowrap">${s}</span>`;
const text = (s, fs = 14, color = INK) => `<span style="font-size: ${fs}px; line-height: ${fs + 8}px; color: ${color}">${s}</span>`;
const bin = (n, w) => n.toString(2).padStart(w, '0');
const digits = (n, b, w) => n.toString(Number(b)).padStart(Number(w), '0');
// 商の色（0〜3）。上位ビットのマスと、右の商の札に同じ色を使う
const Q = [
  { bg: '#eceef1', fg: '#555c63' },
  { bg: '#dbe5f3', fg: '#1e4f8f' },
  { bg: '#d9efe3', fg: '#2f7d5a' },
  { bg: '#f6e2cf', fg: '#8a4b14' },
];
const cellBox = (s, bg, fg, w = 26, h = 28, fs = 15, weight = 600) => `<span style="display: inline-flex; align-items: center; justify-content: center; width: ${w}px; height: ${h}px; background: ${bg}; color: ${fg}; font-family: ${MONO}; font-size: ${fs}px; font-weight: ${weight}">${s}</span>`;
// 桁の列。上位 hi 桁を色で塗り、残りを白で描く。境目に縦線
function strip(s, hi, color, { w = 26, h = 28, fs = 15 } = {}) {
  const cells = [...s].map((d, i) => i < hi ? cellBox(d, color.bg, color.fg, w, h, fs) : cellBox(d, '#ffffff', SUB, w, h, fs, 400));
  return `<span style="display: inline-flex; gap: 2px; padding: 2px; border-radius: 7px; background: ${RULE}">${cells.slice(0, hi).join('')}<span style="width: 2px; background: ${INK}"></span>${cells.slice(hi).join('')}</span>`;
}

// ---- 1. 13 を掛けて左 2 ビットを読む ----
function divideFig() {
  for (let n = 0n; n < 16n; n++) {
    assert.equal(bit.div5(n), n / 5n);
    assert.equal(BigInt('0b' + bin(13n * n, 8).slice(0, 2)), n / 5n);
  }
  assert.equal(13n * 5n, 64n + 1n);
  assert.ok(15n * 5n < 64n * 5n); // ずれ 15/320 が隙間 1/5 = 64/320 に届かない
  // 破れる例: 乗数・桁数を 1 つ減らす（x=7, k=5）と n=14 で外れる。範囲を広げると n=64 で外れる
  const firstBad = (x, k, limit) => { for (let n = 0n; n < limit; n++) if (n * x >> k !== n / 5n) return n; return null; };
  assert.equal(firstBad(7n, 5n, 16n), 14n);
  assert.equal(firstBad(13n, 6n, 16n), null);
  assert.equal(firstBad(13n, 6n, 1000n), 64n);
  assert.equal(64n * 13n >> 6n, 13n);
  assert.equal((5n * 13n) % 16n, 1n);

  const rows = [];
  for (let n = 0n; n < 16n; n++) {
    const q = Number(n / 5n), p = bin(13n * n, 8);
    rows.push(`<div style="display: grid; grid-template-columns: 34px 58px 90px auto 60px; align-items: center; column-gap: 10px; height: 32px">
${mono(n, 17, INK, 600)}${mono(bin(n, 4), 15, SUB)}${mono('× 1101 =', 14, SUB)}${strip(p, 2, Q[q])}<span style="display: inline-flex; align-items: center; gap: 8px">${mono('→', 14, SUB)}${cellBox(q, Q[q].bg, Q[q].fg, 28, 28, 16)}</span></div>`);
    if (n % 5n === 4n) rows.push(`<div style="height: 1px; margin: 3px 0; background: ${RULE}"></div>`);
  }
  const table = col(6,
    `<div style="display: grid; grid-template-columns: 34px 58px 90px 226px 60px; column-gap: 10px">${['n', '二進', '', '積（上位 2│下位 6）', '商'].map(s => text(s, 13, SUB)).join('')}</div>`,
    `<div>${rows.join('')}</div>`);

  const why = card(col(10, serifH('なぜ成り立つか'),
    note(`${mono('13 × 5 = 65 = 64 + 1', 15, INK, 600)}。13 は 64/5 を切り上げた数なので、${mono('13n / 64', 14)} は n/5 より ${mono('n / 320', 14)} だけ大きい。`),
    note(`n ≤ 15 では、そのずれは 15/320 以下で、商が次の整数に上がるまでの隙間 1/5（= 64/320）に届かない。だから全 16 入力で左 2 ビットが商になる。`)), 470);
  const bad = (cond, what) => `<div style="display: grid; grid-template-columns: 200px 1fr; column-gap: 14px; align-items: baseline; padding: 8px 0; border-top: 1px solid ${RULE}">${text(cond, 14, INK)}${text(what, 14, INK)}</div>`;
  const breaks = card(col(8, serifH('幅を変えると破れる'),
    `<div>${bad(`1 ビット少なく ${mono('7n >> 5', 14)}`, `n = 14 で 3（正解は 2）`)}${bad('積を 4 ビットで切る', `5 × 13 = 65 が ${mono('0001', 14)} になり、商の桁が消える`)}${bad('入力を 4 ビットより広げる', `n = 64 で 13（正解は 12）`)}</div>`), 470);

  return page({
    title: '4 ビットを 5 で割る　13 を掛けて、左 2 ビットを読む',
    sub: '割り算の代わりに、掛け算 1 回と「上位を読む」だけ。0〜15 の全入力で、通常の整数除算と一致する',
    body: row(40, table, col(20, why, breaks)),
    foot: `乗数の選び方と、3〜7 進での同じ読み方は docs/cases/arithmetic.md と docs/radix.md にある。SN74284 の Y7:Y6 から同じ 2 ビットを読む案は資料上の検討で、回路での動作は確かめていない。`,
  });
}

// ---- 2. 6 系統 18 例の地図 ----
const FAMILY = [
  { name: '整数の乗除算', sub: '割らずに割る、掛けずに掛ける', color: '#1e4f8f', bg: '#eef3fa' },
  { name: '集合とマスク', sub: '立っているビットを数え、拾う', color: '#2f7d5a', bg: '#edf6f1' },
  { name: 'ワード内の並列演算', sub: '1 語の中の区画を同時に処理', color: '#8a4b14', bg: '#faf1e8' },
  { name: '符号と桁配置', sub: '並べ替えて、隣り合いを保つ', color: '#8a2470', bg: '#f8edf4' },
  { name: 'データ構造', sub: '索引と盤面', color: '#a52f25', bg: '#fbefed' },
  { name: '回路', sub: '桁上げの先読みと GF(2) の積', color: '#3f464d', bg: '#f1f2f4' },
];
function mapFig() {
  const h = x => '0x' + x.toString(16).toUpperCase().padStart(2, '0');
  const p = bit.pixels(250n, 11n), l = bit.lowest(44n), z = bit.zeros(40n);
  const CASES = [
    [0, '01', '5 で割る', 'div5', 'u4 → u2', `div5(14) = ${bit.div5(14n)}`],
    [0, '02', '7 で割る（補正つき）', 'div7', 'u8 → u8', `div7(209) = ${bit.div7(209n)}`],
    [0, '03', '7 で割った余り', 'mod7', 'u32 → 0〜6', `mod7(100) = ${bit.mod7(100n)}`],
    [0, '04', '5 倍をシフトと加算で', 'times5', 'u8 → u11', `times5(52) = ${bit.times5(52n)}`],
    [0, '05', '画素の飽和と平均', 'pixels', 'u8 × 2 → u8', `250, 11 → ${p.saturated}, ${p.average}`],
    [1, '06', '最下位の 1 を取り出す', 'lowest', 'u8', `lowest(44) = ${l.bit}, ${l.rest}`],
    [1, '07', '両端の 0 を数える', 'zeros', 'u8 → 0〜8', `zeros(40) = ${z.clz}, ${z.ctz}`],
    [1, '08', '同じ個数の次の組合せ', 'next', 'u8', `next(7) = ${bit.next(7n)}`],
    [2, '09', '1 の個数（SWAR）', 'pop', 'u8 → 0〜8', `pop(${h(0xb4n)}) = ${bit.pop(0xb4n)}`],
    [2, '10', '区切り文字を探す', 'hasByte', 'u16, u8', `hasByte(0x412C, 0x2C) = ${bit.hasByte(0x412cn, 0x2cn)}`],
    [3, '11', 'Gray 符号の往復', 'gray', 'u8 ↔ u8', `gray(7) = ${bin(bit.gray(7n), 4)}₂`],
    [3, '12', 'Morton 順のキー', 'morton', 'u4 × 2 ↔ u8', `morton(3, 2) = ${bit.morton(3n, 2n)}`],
    [3, '13', 'ビット反転', 'reverse', 'u8', `reverse(0x16) = ${h(bit.reverse(0x16n))}`],
    [3, '14', '抽出と分配', 'gather', 'u8, マスク', `gather(0xAA, 0x36) = ${bit.gather(0xaan, 0x36n)}`],
    [4, '15', 'rank と select', 'rank', 'u8, 位置', `rank(0xB4, 5) = ${bit.rank(0xb4n, 5n)}`],
    [4, '16', '盤面を東へずらす', 'east', 'u64', `east(0x81) = ${h(bit.east(0x81n))}`],
    [5, '17', 'プレフィックス加算', 'add', 'u8 × 2 + c → u9', `add(255, 0, 1) = ${bit.add(255n, 0n, 1n)}`],
    [5, '18', 'GF(2) の積と CRC', 'clmul', 'u8 × 2 → u15', `clmul(3, 3) = ${bit.clmul(3n, 3n)}、crc3(3) = ${bit.crc3(3n)}`],
  ];
  // 例の値を素朴な計算と照合する
  assert.equal(bit.div5(14n), 2n); assert.equal(bit.div7(209n), 29n); assert.equal(bit.mod7(100n), 2n);
  assert.equal(bit.times5(52n), 260n); assert.deepEqual([p.saturated, p.average], [255n, 131n]);
  assert.deepEqual([l.bit, l.rest], [4n, 40n]); assert.deepEqual([z.clz, z.ctz], [2n, 3n]);
  assert.equal(bit.next(7n), 11n); assert.equal(bit.pop(0xb4n), 4n); assert.equal(bit.hasByte(0x412cn, 0x2cn), true);
  assert.equal(bit.gray(7n), 4n); assert.equal(bit.morton(3n, 2n), 13n); assert.equal(bit.reverse(0x16n), 0x68n);
  assert.equal(bit.gather(0xaan, 0x36n), 9n); assert.equal(bit.rank(0xb4n, 5n), 2n); assert.equal(bit.east(0x81n), 2n);
  assert.equal(bit.add(255n, 0n, 1n), 256n); assert.equal(bit.clmul(3n, 3n), 5n); assert.equal(bit.crc3(3n), 5n);
  assert.equal(CASES.length, 18);

  const item = ([, no, ja, fn, width, ex], f) => `<div style="display: grid; grid-template-columns: 30px 1fr; column-gap: 10px; padding: 9px 0; border-top: 1px solid ${RULE}">
${mono(no, 14, f.color, 600)}<div style="display: flex; flex-direction: column; gap: 3px">
<div style="display: flex; justify-content: space-between; gap: 8px; align-items: baseline"><b style="font-size: 15px">${ja}</b>${mono(width, 12, SUB)}</div>
${mono(ex, 13, SUB)}</div></div>`;
  const famCard = i => {
    const f = FAMILY[i];
    return `<div style="box-sizing: border-box; width: 320px; padding: 16px 18px 8px; border-radius: 12px; background: #ffffff; border: 1px solid ${RULE}; border-top: 4px solid ${f.color}">
<div style="font-size: 17px; font-weight: 700; color: ${f.color}">${f.name}</div>
<div style="margin: 2px 0 8px; font-size: 13px; color: ${SUB}">${f.sub}</div>
${CASES.filter(c => c[0] === i).map(c => item(c, f)).join('')}</div>`;
  };
  return page({
    title: 'ビット演算の 6 系統 18 例',
    sub: '番号は docs/index.md と examples/demo.mjs の番号。各例の下の式は、examples/bits.mjs を実際に呼んだ結果',
    body: `<div style="display: flex; gap: 20px; align-items: flex-start">${[0, 1, 2].map(famCard).join('')}</div><div style="display: flex; gap: 20px; align-items: flex-start; margin-top: -16px">${[3, 4, 5].map(famCard).join('')}</div>`,
    foot: `右上の幅は入出力の契約（u8 は符号なし 8 ビット）。幅を外れた入力は RangeError。採用例の確認範囲と、未確認の点は docs/sources/ にある。処理速度は測っていない。`,
  });
}

// ---- 3. 十進の 5 で割る、2〜7 進 ----
const RADIX = [[2n, 4n], [3n, 3n], [4n, 2n], [5n, 2n], [6n, 2n], [7n, 2n]];
function radixFig() {
  const data = RADIX.map(([b, w]) => {
    const N = b ** w - 1n;
    let k = 0n, x;
    for (; ; k++) {
      x = (b ** k + 4n) / 5n;
      let ok = true;
      for (let n = 0n; n <= N; n++) if (n * x / b ** k !== n / 5n) ok = false;
      if (ok) break;
    }
    const W = BigInt((N * x).toString(Number(b)).length);
    return { b, w, N, x, k, W };
  });
  // docs/radix.md の表と同じ値
  assert.deepEqual(data.map(d => [d.x, d.k, d.W]), [[13n, 6n, 8n], [49n, 5n, 7n], [13n, 3n, 4n], [1n, 1n, 2n], [44n, 3n, 5n], [10n, 2n, 4n]]);
  for (const d of data) for (const n of [4n, 5n]) assert.equal(BigInt(parseInt(digits(n * d.x, d.b, d.W).slice(0, Number(d.W - d.k)), Number(d.b)) || 0), n / 5n);

  const head = `<div style="display: grid; grid-template-columns: 70px 120px 90px 70px 1fr 1fr; column-gap: 14px; padding-bottom: 8px">${['基数', '入力', '乗数 x', '落とす', 'n = 4 の積', 'n = 5 の積'].map(s => text(s, 13, SUB)).join('')}</div>`;
  const line = d => {
    const hi = Number(d.W - d.k);
    const prod = n => `<span style="display: inline-flex; align-items: center; gap: 8px">${strip(digits(n * d.x, d.b, d.W), hi, Q[Number(n / 5n)], { w: 22, h: 26, fs: 14 })}${mono('→ ' + n / 5n, 14, SUB)}</span>`;
    return `<div style="display: grid; grid-template-columns: 70px 120px 90px 70px 1fr 1fr; column-gap: 14px; align-items: center; padding: 10px 0; border-top: 1px solid ${RULE}${d.b === 5n ? `; background: ${PANEL}` : ''}">
${mono(d.b + ' 進', 16, INK, 600)}${text(`${d.w} 桁（0〜${d.N}）`, 14)}${mono(`${d.x} = ${d.x.toString(Number(d.b))}<sub>${d.b}</sub>`, 14)}${text(`${d.k} 桁`, 14)}${prod(4n)}${prod(5n)}</div>`;
  };
  return page({
    title: '十進の 5 で割る　2〜7 進で、積の何桁を読むか',
    sub: '各基数で、乗数 x（bᵏ / 5 を切り上げた整数）を掛けて下位 k 桁を落とす。k は全入力で商が合う最小の桁数。積はその基数で書いた',
    body: col(0, head, data.map(line).join('')),
    foot: `太線の左が商。5 進だけは 5 が基数そのものなので、乗数 1 で 1 桁落とすだけになる。2 進と 4 進は 2⁶ = 4³ なので同じ乗数 13 を使う。各基数の実装とテストは兄弟リポジトリの cheatsheat/ にある。物理的な多値回路での動作は確かめていない。`,
  });
}

export const figures = {
  BitDivide: { title: '4 ビットを 5 で割る', png: 'divide.png', get html() { return divideFig(); } },
  BitMap: { title: 'ビット演算の 6 系統 18 例', png: 'map.png', get html() { return mapFig(); } },
  BitRadix: { title: '十進の 5 で割る、2〜7 進', png: 'radix.png', get html() { return radixFig(); } },
};
