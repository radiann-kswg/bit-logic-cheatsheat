// README と docs/ の図（10 枚）。node docs/design/work/build.mjs bit で書き出す。
// 図に書く値と例は examples/bits.mjs を実行して作り、言い切る文は assert で確かめる
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import * as bit from '../../../examples/bits.mjs';
import { lampOrders } from '../../../examples/lamps.mjs';
// 3〜7 進の範囲検索は兄弟リポジトリ（同じ MultiValuedLogic/ の下）の cheatsheat を実行して数える
const SIBS = await Promise.all(['trit', 'quadit', 'quint', 'sext', 'sept'].map(n => import(new URL(`../../../../${n}-logic/cheatsheat/examples/radix.mjs`, import.meta.url))));
import { SANS, MONO, INK, SUB, PANEL, RULE, serifH, note, small, col, row, card, page as libPage } from './lib.mjs';
// 図の文字は 16px 以上（GitHub の表示幅 830px で約 12px）。小さく指定した文字はここで 16px に上げる
const page = o => libPage(o).replace(/font-size: (\d+(?:\.\d+)?)px/g, (m, n) => +n < 16 ? 'font-size: 16px' : m);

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

// ---- 1. 13 を掛けて左 2 ビットが商、右 6 ビット L を 5 倍して左 3 ビットが余り ----
// 色の役割は 6 リポジトリの除算の図で共通: 商＝紺、余りの材料 L＝淡い琥珀、余り＝濃い琥珀、使わない桁＝白
const DV = {
  q: { bg: '#1f4e8c', fg: '#ffffff', bd: '#1f4e8c', ink: '#1f4e8c' },
  l: { bg: '#fbe6c8', fg: '#7a4210', bd: '#e8bf86', ink: '#8a4b14' },
  r: { bg: '#e0973a', fg: '#2b1700', bd: '#c27a1f', ink: '#8a4b14' },
  x: { bg: '#ffffff', fg: '#9aa0a6', bd: RULE, ink: SUB },
};
const dv = (d, role, { w = 20, h = 26, fs = 16 } = {}) => `<span style="display: inline-flex; align-items: center; justify-content: center; width: ${w}px; height: ${h}px; box-sizing: border-box; border-radius: 4px; border: 1px solid ${DV[role].bd}; background: ${DV[role].bg}; color: ${DV[role].fg}; font-family: ${MONO}; font-size: ${fs}px; font-weight: 700">${d}</span>`;
const dvs = (s, role, o) => `<span style="display: inline-flex; gap: 3px">${[...s].map(d => dv(d, role, o)).join('')}</span>`;
const vbar = h => `<span style="display: inline-block; flex: none; width: 2px; height: ${h}px; background: ${INK}"></span>`;
const pairBits = (left, right, lr, rr, o = {}) => `<span style="display: inline-flex; align-items: center; gap: 5px">${dvs(left, lr, o)}${vbar((o.h ?? 26) + 6)}${dvs(right, rr, o)}</span>`;
const dvKey = (role, s) => `<span style="display: inline-flex; align-items: center; gap: 8px; white-space: nowrap">${dv('', role, { w: 22, h: 22 })}${text(s, 16)}</span>`;
const dvCap = (role, s) => `<span style="font-size: 16px; line-height: 22px; font-weight: ${role === 'x' ? 400 : 700}; color: ${DV[role].ink}; white-space: nowrap">${s}</span>`;
const BIGB = { w: 30, h: 36, fs: 19 };
const heroBits = (left, right, lr, rr, capL, capR) => `<div style="display: inline-grid; grid-template-columns: auto 14px auto; justify-items: center; align-items: center; row-gap: 8px">${dvs(left, lr, BIGB)}${vbar(44)}${dvs(right, rr, BIGB)}${capL}<span></span>${capR}</div>`;
const dvPill = (role, s) => `<span style="display: inline-block; padding: 4px 12px; border-radius: 8px; background: ${DV[role].bg}; color: ${DV[role].fg}; border: 1px solid ${DV[role].bd}; font-size: 16px; font-weight: 700; white-space: nowrap">${s}</span>`;
// 一度目（8 ビット、2│6）と二度目（全域で 9 ビット、3│6）。examples/demo.mjs と同じ区切り
function twice5(n) {
  const p = 13n * n, L = p & 63n, s = 5n * L;
  const a = bin(p, 8), c = bin(s, 9);
  return { q: p >> 6n, r: s >> 6n, L, s, top: a.slice(0, 2), low: a.slice(2), left: c.slice(0, 3), right: c.slice(3) };
}

function divideFig() {
  let maxS = 0n;
  for (let n = 0n; n < 16n; n++) {
    assert.equal(bit.div5(n), n / 5n);
    assert.equal(BigInt('0b' + bin(13n * n, 8).slice(0, 2)), n / 5n);
    const t = twice5(n);
    assert.equal(t.q, n / 5n); assert.equal(t.r, n % 5n);
    assert.equal(BigInt('0b' + t.left), n % 5n);
    assert.equal(t.s, (n % 5n) * 64n + n); // 5L = 余り·64 + n·e（e = 1）
    if (t.s > maxS) maxS = t.s;
  }
  assert.equal(13n * 5n, 64n + 1n);
  assert.ok(15n * 1n < 64n); // N·e < B（厳密）
  assert.equal(maxS, 270n); assert.equal(maxS.toString(2).length, 9); assert.equal(twice5(14n).s, 270n);
  const t7 = twice5(7n);
  assert.deepEqual([t7.top, t7.low, t7.left, t7.right, t7.q, t7.r], ['01', '011011', '010', '000111', 1n, 2n]);
  // 破れる例: 乗数・桁数を 1 つ減らす（x=7, k=5）と n=14 で外れる。範囲を広げると n=64 で外れる
  const firstBad = (x, k, limit) => { for (let n = 0n; n < limit; n++) if (n * x >> k !== n / 5n) return n; return null; };
  assert.equal(firstBad(7n, 5n, 16n), 14n);
  assert.equal(14n * 7n >> 5n, 3n);
  assert.equal(firstBad(13n, 6n, 16n), null);
  assert.equal(firstBad(13n, 6n, 1000n), 64n);
  assert.equal(64n * 13n >> 6n, 13n);
  assert.equal((5n * 13n) % 16n, 1n);

  // n = 7 の流れ
  const stage = (name, eq, body) => `<div style="box-sizing: border-box; width: 360px; padding: 18px 20px; border-radius: 12px; border: 1px solid ${RULE}; background: #ffffff; display: flex; flex-direction: column; gap: 12px">${serifH(name)}<div>${mono(eq, 16, INK, 400)}</div>${body}</div>`;
  const hero = `<div style="box-sizing: border-box; padding: 24px; border-radius: 16px; background: ${PANEL}">${col(16,
    `<div style="display: flex; align-items: baseline; justify-content: space-between">${serifH('n = 7 を 5 で割る')}<div style="display: flex; gap: 18px">${dvKey('q', '商')}${dvKey('l', '余りの材料 L')}${dvKey('r', '余り')}${dvKey('x', '使わない')}</div></div>`,
    `<div style="display: flex; align-items: stretch; gap: 16px">
${stage('①　一度目の積', 'n × 13 = 0111₂ × 1101₂<br>（7 × 13 = 91）', heroBits(t7.top, t7.low, 'q', 'l', dvCap('q', `商 ${t7.q}`), dvCap('l', '余りの材料 L')))}
<div style="flex: none; width: 96px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; text-align: center; white-space: nowrap"><span style="font-size: 30px; line-height: 30px; color: ${DV.l.ink}">⟶</span>${text('右 6 ビット<br>だけ × 5', 16)}</div>
${stage('②　二度目の積', 'L × 5 = 011011₂ × 101₂<br>（27 × 5 = 135）', heroBits(t7.left, t7.right, 'r', 'x', dvCap('r', `余り ${t7.r}`), dvCap('x', '使わない')))}
<div style="flex: none; width: 100px; display: flex; flex-direction: column; justify-content: center; gap: 10px">${dvPill('q', `商 ${t7.q}`)}${dvPill('r', `余り ${t7.r}`)}${mono('7 = 5·1 + 2', 16, SUB)}</div>
</div>`)}</div>`;

  const COLS = '30px 50px 196px 222px 30px 40px';
  const rows = [];
  for (let n = 0n; n < 16n; n++) {
    const t = twice5(n), mark = n === 7n;
    rows.push(`<div style="display: grid; grid-template-columns: ${COLS}; align-items: center; column-gap: 8px; height: 32px; padding: 0 12px; border-radius: 8px; ${mark ? `box-shadow: inset 0 0 0 2px ${INK}; background: #ffffff` : ''}">
${mono(n, 16, INK, 600)}${mono(bin(n, 4), 16, SUB)}${pairBits(t.top, t.low, 'q', 'l')}${pairBits(t.left, t.right, 'r', 'x')}<span style="text-align: center">${mono(t.q, 17, DV.q.ink, 700)}</span><span style="text-align: center">${mono(t.r, 17, DV.r.ink, 700)}</span></div>`);
    if (n % 5n === 4n) rows.push(`<div style="height: 1px; margin: 3px 12px; background: ${RULE}"></div>`);
  }
  const table = col(6,
    `<div style="display: grid; grid-template-columns: ${COLS}; column-gap: 8px; padding: 0 12px">${['n', '二進', '① n × 13', '② L × 5', '商', '余り'].map(s => text(s, 16, SUB)).join('')}</div>`,
    `<div>${rows.join('')}</div>`);

  const why = card(col(10, serifH('なぜ成り立つか'),
    note(mono('13 × 5 = 65 = 64 + 1', 16, INK, 600)),
    note('64 より 1 大きい。このずれが e = 1。'),
    note(`① ${mono('13n = 商·64 + L', 16)}`),
    note(`② ${mono('5L = 余り·64 + n', 16)}`),
    note(`n ≤ 15 &lt; 64 なので、②の左 3 ビットには余りだけが残る。同じ理由で①の左 2 ビットが商になる。`),
    small('条件 N·e = 15 &lt; 64 は厳密。')), 330);
  const bad = (cond, what) => `<div style="display: flex; flex-direction: column; gap: 2px; padding: 8px 0; border-top: 1px solid ${RULE}">${text(cond, 16, INK)}${text(what, 16, SUB)}</div>`;
  const breaks = card(col(8, serifH('幅を変えると破れる'),
    `<div>${bad(`1 ビット少なく ${mono('7n >> 5', 16)}`, `n = 14 で 3（正解は 2）`)}${bad('一度目を 4 ビットで切る', `5 × 13 = 65 が ${mono('0001', 16)} になり、商の桁が消える`)}${bad('入力を 4 ビットより広げる', `n = 64 で 13（正解は 12）`)}${bad('二度目を 8 ビットに収める', `n = 14 の L × 5 = 270 は 9 ビット。左は 3 ビット要る`)}</div>`), 330);

  return page({
    title: '4 ビットを 5 で割る　一度目の左が商、二度目の左が余り',
    sub: '13 を掛けて左 2 ビットが商。右 6 ビット L に 5 を掛けて左 3 ビットが余り。0〜15 の全入力で一致する',
    body: col(28, hero, row(36, table, col(20, why, breaks))),
    foot: `枠の行（n = 7）が上の流れ。乗数の選び方と、3〜7 進での同じ読み方は docs/cases/arithmetic.md と docs/radix.md にある。SN74284 の Y7:Y6 から同じ 2 ビットを読む案は資料上の検討で、回路での動作は確かめていない。`,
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
    [2, '10', '区切り文字を探す', 'hasByte', 'u16, u8', [`hasByte(0x412C, 0x2C)`, `= ${bit.hasByte(0x412cn, 0x2cn)}`]],
    [3, '11', 'Gray 符号の往復', 'gray', 'u8 ↔ u8', `gray(7) = ${bin(bit.gray(7n), 4)}₂`],
    [3, '12', 'Morton 順のキー', 'morton', 'u4 × 2 ↔ u8', `morton(3, 2) = ${bit.morton(3n, 2n)}`],
    [3, '13', 'ビット反転', 'reverse', 'u8', `reverse(0x16) = ${h(bit.reverse(0x16n))}`],
    [3, '14', '抽出と分配', 'gather', 'u8, マスク', `gather(0xAA, 0x36) = ${bit.gather(0xaan, 0x36n)}`],
    [4, '15', 'rank と select', 'rank', 'u8, 位置', `rank(0xB4, 5) = ${bit.rank(0xb4n, 5n)}`],
    [4, '16', '盤面を東へずらす', 'east', 'u64', `east(0x81) = ${h(bit.east(0x81n))}`],
    [5, '17', 'プレフィックス加算', 'add', 'u8 × 2 + c → u9', `add(255, 0, 1) = ${bit.add(255n, 0n, 1n)}`],
    [5, '18', 'GF(2) の積と CRC', 'clmul', 'u8 × 2 → u15', [`clmul(3, 3) = ${bit.clmul(3n, 3n)}`, `crc3(3) = ${bit.crc3(3n)}`]],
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

  // 名前・呼んだ結果・入出力の幅を 1 行ずつ（16px でカードの幅に収める）
  const item = ([, no, ja, fn, width, ex], f) => `<div style="display: grid; grid-template-columns: 26px 1fr; column-gap: 10px; padding: 9px 0; border-top: 1px solid ${RULE}">
${mono(no, 16, f.color, 600)}<div style="display: flex; flex-direction: column; gap: 2px">
<b style="font-size: 16px; line-height: 24px">${ja}</b>
${[ex].flat().map(e => mono(e, 16, INK)).join('')}
${mono('幅 ' + width, 16, SUB)}</div></div>`;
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
    foot: `幅は入出力の契約（u8 は符号なし 8 ビット）。採用例の確認範囲と、未確認の点は docs/sources/ にある。`,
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

// ---- 4〜6. 各系統の例をビットのマスで見せる ----
const TINT = {
  green: { bg: '#d9efe3', fg: '#2f7d5a' }, orange: { bg: '#f6e2cf', fg: '#8a4b14' }, blue: Q[1],
  purple: { bg: '#f3e0ec', fg: '#8a2470' }, red: { bg: '#f7dfdc', fg: '#a52f25' }, gray: { bg: '#e3e6ea', fg: '#3f464d' },
};
const hex = (x, w = 2) => '0x' + x.toString(16).toUpperCase().padStart(w, '0');
// 1 行のビット列。左が最上位。hl(i) はビット位置 i（最下位 = 0）の色。group 桁ごとにすき間を空ける
function bits(label, v, w, hl = () => null, right = '', { cw = 22, lw = 104, group = 0 } = {}) {
  const cells = [...bin(v, w)].map((d, j) => {
    const i = w - 1 - j, c = hl(i, d === '1');
    const box = c ? cellBox(d, c.bg, c.fg, cw, 26, 14) : cellBox(d, '#ffffff', SUB, cw, 26, 14, 400);
    return group && j && j % group === 0 ? `<span style="width: 5px"></span>${box}` : box;
  });
  return `<div style="display: grid; grid-template-columns: ${lw}px auto 1fr; column-gap: 10px; align-items: center; min-height: 32px">${mono(label, 13, SUB)}<span style="display: inline-flex; gap: 2px; padding: 2px; border-radius: 6px; background: ${RULE}; justify-self: start">${cells.join('')}</span>${mono(right, 13, INK)}</div>`;
}
const ones = c => (i, one) => one ? c : null;
const caseCard = (f, no, title, fn, body, w = 484) => `<div style="box-sizing: border-box; width: ${w}px; padding: 16px 20px 18px; border-radius: 12px; background: #ffffff; border: 1px solid ${RULE}; border-top: 4px solid ${f.color}">
<div style="display: flex; align-items: baseline; gap: 10px; margin-bottom: 10px">${mono(no, 15, f.color, 700)}<b style="font-size: 16px">${title}</b>${mono(fn, 13, SUB)}</div>
${body}</div>`;
const say = s => `<div style="margin-top: 8px; font-size: 13px; line-height: 20px; color: ${SUB}">${s}</div>`;
const two = (l, r) => `<div style="display: flex; gap: 32px; align-items: flex-start"><div style="display: flex; flex-direction: column; gap: 32px">${l.join('')}</div><div style="display: flex; flex-direction: column; gap: 32px">${r.join('')}</div></div>`;

function masksFig() {
  const [S, W] = [FAMILY[1], FAMILY[2]];
  // 06
  const x6 = 44n, neg = -x6 & 255n, l = bit.lowest(x6);
  assert.deepEqual([l.bit, l.rest, neg], [x6 & neg, x6 & (x6 - 1n), 212n]);
  assert.deepEqual([l.bit, l.rest], [4n, 40n]);
  assert.deepEqual(bit.lowest(0n), { bit: 0n, rest: 0n });
  const at2 = (i, one) => i === 2 ? TINT.green : null;
  const c06 = caseCard(S, '06', '最下位の 1 を取り出し、消す', 'lowest', [
    bits('x = 44', x6, 8, at2),
    bits('−x', neg, 8, at2),
    bits('x & −x', l.bit, 8, ones(TINT.green), `= ${l.bit}`),
    bits('x − 1', x6 - 1n, 8, at2),
    bits('x & (x − 1)', l.rest, 8, ones(TINT.gray), `= ${l.rest}`),
  ].join('') + say('引くと最下位の 1 とその下が反転する（緑の列）。0 を渡すと両方 0。'));
  // 07
  const x7 = 40n, z = bit.zeros(x7);
  let fill = x7; for (const d of [1n, 2n, 4n]) fill |= fill >> d;
  const tail = ((x7 & -x7) - 1n) & 255n;
  assert.deepEqual([z.clz, z.ctz, bit.pop(fill), bit.pop(tail)], [2n, 3n, 6n, 3n]);
  assert.deepEqual(bit.zeros(0n), { clz: 8n, ctz: 8n });
  const c07 = caseCard(S, '07', '両端の 0 を数える', 'zeros', [
    bits('x = 40', x7, 8, (i, one) => i > 5 ? TINT.blue : i < 3 ? TINT.orange : null),
    bits('下へ埋める', fill, 8, ones(TINT.blue), `CLZ = ${z.clz}`),
    bits('最下位より下', tail, 8, ones(TINT.orange), `CTZ = ${bit.pop(tail)}`),
  ].join('') + say(`青が先頭の 0（CLZ = 8 − ${bit.pop(fill)}）、橙が末尾の 0（CTZ）。0 ではどちらも 8。`));
  // 08
  const seq = []; for (let v = 7n; v !== null; v = bit.next(v)) seq.push(v);
  assert.equal(seq.length, 56); // 8 個から 3 個を選ぶ組合せの数
  assert.ok(seq.every(v => bit.pop(v) === 3n) && seq.every((v, i) => !i || v > seq[i - 1]));
  assert.equal(seq.at(-1), 224n);
  const c08 = caseCard(S, '08', '同じ個数の次の組合せ', 'next',
    seq.slice(0, 5).map((v, i) => bits(i ? `next → ${v}` : `x = ${v}`, v, 8, ones(TINT.green))).join('') +
    `<div style="padding: 2px 0 2px 114px">${mono('⋮', 14, SUB)}</div>` +
    bits(`${seq.at(-1)}`, seq.at(-1), 8, ones(TINT.green), 'next → null') +
    say(`7 から始めると、3 個の 1 の並びを小さい順に全 ${seq.length} 通り（₈C₃）たどり、224 で終わる。`));
  // 09
  const x9 = 0xb4n, pairs = x9 - ((x9 >> 1n) & 0x55n), halves = (pairs & 0x33n) + ((pairs >> 2n) & 0x33n);
  assert.deepEqual([pairs, halves, bit.pop(x9)], [0x64n, 0x31n, 4n]);
  const c09 = caseCard(W, '09', '1 の個数を区画ごとに足す', 'pop', [
    bits(`x = ${hex(x9)}`, x9, 8, ones(TINT.orange), '', { group: 2 }),
    bits('2 ビットずつ', pairs, 8, () => TINT.orange, '1, 2, 1, 0', { group: 2 }),
    bits('4 ビットずつ', halves, 8, () => TINT.orange, '3, 1', { group: 4 }),
    bits('8 ビット', bit.pop(x9), 8, () => TINT.orange, `= ${bit.pop(x9)}`),
  ].join('') + say('各区画の小計は 2・4・8 を超えないので、隣の区画にあふれない。'));
  // 10
  const w10 = 0x412cn, c10 = 0x2cn, z10 = w10 ^ (c10 * 0x0101n), d10 = (z10 - 0x0101n) & 0xffffn, nz = ~z10 & 0xffffn;
  assert.deepEqual([z10, d10, nz, d10 & nz & 0x8080n], [0x6d00n, 0x6bffn, 0x92ffn, 0x0080n]);
  assert.equal(bit.hasByte(w10, c10), true);
  assert.equal(bit.hasByte(0x4141n, c10), false);
  const lowByte = i => i < 8 ? TINT.orange : null, o16 = { cw: 14, lw: 100 };
  const c10c = caseCard(W, '10', '2 バイトのどちらかに区切りがあるか', 'hasByte', [
    bits('w', w10, 16, () => null, hex(w10, 4), o16),
    bits('c × 0x0101', c10 * 0x0101n, 16, () => null, hex(c10 * 0x0101n, 4), o16),
    bits('z = w ⊕ …', z10, 16, lowByte, hex(z10, 4), o16),
    bits('z − 0x0101', d10, 16, lowByte, hex(d10, 4), o16),
    bits('上位ビット', d10 & nz & 0x8080n, 16, ones(TINT.orange), '≠ 0', o16),
  ].join('') + say(`一致したバイトは 0 になり、借りで最上位が立つ（& ~z & 0x8080 で拾う）。0x2C（コンマ）は下位バイトにある。存在の判定だけに使う。`));
  return page({
    title: '集合とワード内の並列演算　06–10',
    sub: '8 ビットを 1 語として、ループを使わずに数える・拾う・探す。値は examples/bits.mjs を呼んだ結果',
    body: two([c06, c07, c09], [c08, c10c]),
    foot: `緑は集合とマスク、橙はワード内の並列演算（6 系統の色は図 2 と同じ）。式の導出、0 や最大値での扱い、参照した実装は docs/cases/masks.md にある。命令ごとの処理速度は測っていない。`,
  });
}

function layoutFig() {
  const [C, D] = [FAMILY[3], FAMILY[4]];
  // 11
  for (let n = 0n; n < 256n; n++) {
    assert.equal(bit.ungray(bit.gray(n)), n);
    assert.equal(bit.pop(bit.gray(n) ^ bit.gray((n + 1n) & 255n)), 1n);
  }
  const grow = (n, prev) => {
    const flip = (a, b) => (i, one) => prev === null ? null : ((a ^ b) >> BigInt(i)) & 1n ? TINT.purple : null;
    const bb = prev === null ? 0n : n ^ prev, gg = prev === null ? 0n : bit.gray(n) ^ bit.gray(prev);
    return `<div style="display: grid; grid-template-columns: 34px auto auto 1fr; column-gap: 14px; align-items: center; min-height: 32px">${mono(n, 14, INK, 600)}${bits('', n, 4, flip(n, prev ?? n), '', { lw: 0 })}${bits('', bit.gray(n), 4, flip(bit.gray(n), bit.gray(prev ?? n)), '', { lw: 0 })}${mono(prev === null ? '' : `${bit.pop(bb)} / ${bit.pop(gg)}`, 13, SUB)}</div>`;
  };
  const c11 = caseCard(C, '11', '隣の位置を 1 ビットの変化で', 'gray / ungray',
    `<div style="display: grid; grid-template-columns: 34px 118px 118px 1fr; column-gap: 14px">${['n', '二進', 'Gray', '変化'].map(s => text(s, 12, SUB)).join('')}</div>` +
    [5n, 6n, 7n, 8n, 9n].map((n, i, a) => grow(n, i ? a[i - 1] : null)).join('') +
    say('下位 4 ビットだけ描いた。二進では 7 → 8 で 4 ビット変わるが、Gray では全 256 個の隣どうし（255 → 0 も）で 1 ビットだけ。'));
  // 12
  const R12 = bit.mortonRanges(1n, 1n, 2n, 2n).map(([p, q]) => [Number(p), Number(q)]);
  assert.deepEqual(R12, [[3, 3], [6, 6], [9, 9], [12, 12]]);
  const rin = new Set(R12.map(([p]) => p)), rlo = R12[0][0], rhi = R12.at(-1)[1];
  const rkind = k => rin.has(Number(k)) ? 'in' : k > rlo && k < rhi ? 'skip' : 'out';
  const SKIPBG = '#e3e8ee', hatch = id => `<defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${SKIPBG}"></rect><line x1="0" y1="0" x2="0" y2="6" stroke="#8c96a1" stroke-width="2"></line></pattern></defs>`;
  const cell = 34, ox = 24, oy = 22, pts = [];
  let grid = '';
  for (let y = 0n; y < 4n; y++) for (let x = 0n; x < 4n; x++) {
    const k = bit.morton(x, y), cx = ox + Number(x) * cell + cell / 2, cy = oy + Number(y) * cell + cell / 2;
    assert.deepEqual(bit.split(k), [x, y]);
    pts[Number(k)] = [cx, cy];
    const rk = rkind(k);
    grid += `<rect x="${cx - cell / 2 + 1}" y="${cy - cell / 2 + 1}" width="${cell - 2}" height="${cell - 2}" rx="4" fill="${rk === 'in' ? INK : rk === 'skip' ? 'url(#rHatch)' : k === 13n ? TINT.purple.bg : PANEL}"></rect>`;
  }
  // 範囲 (1,1)〜(2,2) の枠
  grid += `<rect x="${ox + cell - 2}" y="${oy + cell - 2}" width="${2 * cell + 4}" height="${2 * cell + 4}" rx="6" fill="none" stroke="${INK}" stroke-width="2.5"></rect>`;
  const path = `<path d="M ${pts.map(p => p.join(' ')).join(' L ')}" fill="none" stroke="${C.color}" stroke-width="1.6" stroke-opacity="0.55"></path>`;
  const nums = pts.map(([cx, cy], k) => { const rk = rkind(k), bg = rk === 'in' ? INK : rk === 'skip' ? SKIPBG : k === 13 ? TINT.purple.bg : PANEL; return `<text x="${cx}" y="${cy + 5}" text-anchor="middle" style="font-family: ${MONO}; font-size: 14px; font-weight: ${k === 13 || rk === 'in' ? 700 : 400}; fill: ${rk === 'in' ? '#ffffff' : k === 13 ? C.color : INK}; stroke: ${bg}; stroke-width: 4px; paint-order: stroke">${k}</text>`; }).join('');
  const axes = [0, 1, 2, 3].map(i => `<text x="${ox + i * cell + cell / 2}" y="14" text-anchor="middle" style="font-family: ${MONO}; font-size: 12px; fill: ${SUB}">${i}</text><text x="${ox - 10}" y="${oy + i * cell + cell / 2 + 4}" text-anchor="middle" style="font-family: ${MONO}; font-size: 12px; fill: ${SUB}">${i}</text>`).join('');
  const zsvg = `<svg role="img" aria-label="x と y が 0〜3 の格子に Morton のキーを書き、キーの順に線で結ぶと Z の形をくり返す。x・y が 1〜2 の 4 マス（3・6・9・12）を枠で囲み、間の番号の 6 マスに斜線" width="166" height="180" viewBox="0 0 166 180" style="display: block; flex: none">${hatch('rHatch')}${grid}${path}${nums}${axes}<text x="${ox + 2 * cell}" y="${oy + 4 * cell + 18}" text-anchor="middle" style="font-family: ${SANS}; font-size: 12px; fill: ${SUB}">x →　　↓ y</text></svg>`;
  assert.equal(bit.morton(3n, 2n), 13n);
  const xy = (i, one) => i % 2 ? TINT.orange : TINT.blue;
  // 範囲検索: 番号 3〜12 の列と、各軸 b−1〜b の 2×2 の比較（3〜7 進は兄弟の mortonRanges を実行）
  const sx = 2, sp = 34, sw = 30, n12 = rhi - rlo + 1;
  let st = hatch('rHatchS');
  for (let i = 0; i < n12; i++) {
    const k = rlo + i, rk = rkind(BigInt(k)), px = sx + i * sp;
    st += `<rect x="${px}" y="4" width="${sw}" height="30" rx="4" fill="${rk === 'in' ? INK : 'url(#rHatchS)'}"></rect>`;
    if (rk === 'in') st += `<rect x="${px - 2}" y="2" width="${sw + 4}" height="34" rx="5" fill="none" stroke="${INK}" stroke-width="2"></rect>`;
    st += `<text x="${px + sw / 2}" y="25" text-anchor="middle" style="font-family: ${MONO}; font-size: 14px; font-weight: ${rk === 'in' ? 700 : 400}; fill: ${rk === 'in' ? '#ffffff' : INK}; stroke: ${rk === 'in' ? INK : SKIPBG}; stroke-width: 4px; paint-order: stroke">${k}</text>`;
  }
  const strip12 = `<svg role="img" aria-label="キー 3〜12 の 10 個のうち、範囲内は 3・6・9・12 の 4 個" width="${sx * 2 + n12 * sp}" height="38" viewBox="0 0 ${sx * 2 + n12 * sp} 38" style="display: block">${st}</svg>`;
  const cmp = [[2n, bit.mortonRanges(1n, 1n, 2n, 2n)], ...SIBS.map(R => [R.b, R.mortonRanges(R.b - 1n, R.b - 1n, R.b, R.b)])].map(([b, rs]) => {
    const all = Number(rs.at(-1)[1] - rs[0][0] + 1n), inn = rs.reduce((a, [p, q]) => a + Number(q - p + 1n), 0);
    assert.equal(inn, 4); assert.equal(all, Number(b ** 3n + 2n));
    return [Number(b), all, all - inn];
  });
  assert.deepEqual(cmp.map(r => r[1]), [10, 29, 66, 127, 218, 345]);
  const ct = (v, head = false, strong = false) => `<span style="padding: 3px 0; text-align: ${head ? 'left' : 'right'}; font-family: ${head ? SANS : MONO}; font-size: 13px; ${strong ? 'font-weight: 700; ' : ''}color: ${head ? SUB : INK}">${v}</span>`;
  const cmpTable = `<div style="display: grid; grid-template-columns: 92px repeat(6, 1fr); column-gap: 8px; padding: 6px 10px; border-radius: 8px; background: ${PANEL}">${ct('基数 b', true)}${cmp.map(([b]) => ct(b, false, true)).join('')}${ct('両端込み', true)}${cmp.map(r => ct(r[1])).join('')}${ct('うち範囲外', true)}${cmp.map(r => ct(r[2])).join('')}</div>`;
  const rangeBlock = `<div style="margin-top: 14px; padding-top: 12px; border-top: 1px dashed ${RULE}; display: flex; flex-direction: column; gap: 8px">
<div style="display: flex; align-items: baseline; gap: 10px"><b style="font-size: 15px">長方形の範囲検索</b>${mono('mortonRanges(1n, 1n, 2n, 2n)', 13, SUB)}</div>
${strip12}
${mono(`→ ${R12.map(([p, q]) => `[${p}, ${q}]`).join(' ')}`, 13, INK)}
${say('格子の枠（x・y が 1〜2）の 4 マスは 3・6・9・12。間の 10 個のうち斜線の 6 個は範囲外で、区間を分けて飛ばす。各軸を b−1〜b に取ると、3〜7 進でも 4 マスの間に b³ − 2 個が入る（各基数の mortonRanges の実行結果。三進の 9×9 の図は trit-logic の cheatsheat にある）。')}
${cmpTable}
</div>`;
  const c12 = caseCard(C, '12', '座標を Morton 順のキーに', 'morton / split',
    `<div style="display: flex; gap: 16px; align-items: flex-start">${zsvg}<div style="display: flex; flex-direction: column; gap: 2px; padding-top: 8px">${bits('x = 3', 3n, 4, () => TINT.blue, '', { lw: 40, cw: 16 })}${bits('y = 2', 2n, 4, () => TINT.orange, '', { lw: 40, cw: 16 })}${bits('キー', 13n, 8, xy, '= 13', { lw: 40, cw: 16 })}</div></div>` +
    say('x を偶数位置（青）、y を奇数位置（橙）に交互に置く。上位の桁が同じなら正方形の区画の中でキーが続く。3 → 4 のように隣でない位置へ飛ぶこともある。') + rangeBlock);
  // 13
  let r = 0x16n; const stages = [];
  for (const [d, m] of [[1n, 0x55n], [2n, 0x33n], [4n, 0x0fn]]) { r = ((r & m) << d) | ((r >> d) & m); stages.push([d, r]); }
  assert.equal(r, bit.reverse(0x16n)); assert.equal(r, 0x68n);
  for (let v = 0n; v < 256n; v++) assert.equal(bit.reverse(bit.reverse(v)), v);
  const c13 = caseCard(C, '13', 'ビットの並びを逆にする', 'reverse', [
    bits(`x = ${hex(0x16n)}`, 0x16n, 8, ones(TINT.purple), '', { lw: 128 }),
    ...stages.map(([d, v]) => bits(`${d} ビットずつ交換`, v, 8, ones(TINT.purple), d === 4n ? `= ${hex(v)}` : '', { group: Number(2n * d), lw: 128 })),
  ].join('') + say('隣どうし、2 ビット組、4 ビット組の順に入れ替えると、8 回の取り出しが 3 段で済む。先頭の 0 も数に入れて反転する。'));
  // 14
  const m14 = 0x36n, x14 = 0xaan, g = bit.gather(x14, m14), s = bit.scatter(g, m14);
  assert.deepEqual([g, s], [9n, 0x22n]);
  for (let v = 0n; v < 256n; v++) assert.equal(bit.scatter(bit.gather(v, m14), m14), v & m14);
  const inMask = i => (m14 >> BigInt(i)) & 1n;
  const c14 = caseCard(C, '14', 'まばらな位置を詰める・配る', 'gather / scatter', [
    bits(`m = ${hex(m14)}`, m14, 8, ones(TINT.purple), '', { lw: 128 }),
    bits(`x = ${hex(x14)}`, x14, 8, i => inMask(i) ? TINT.purple : null, '', { lw: 128 }),
    bits('gather(x, m)', g, 8, i => i < 4 ? TINT.purple : null, `= ${g}`, { lw: 128 }),
    bits('scatter(9, m)', s, 8, i => inMask(i) ? TINT.purple : null, `= ${hex(s)}`, { lw: 128 }),
  ].join('') + say('m の 1 の位置（1, 2, 4, 5）だけを下から順に読み、下位へ詰める。配り直すと x & m に戻り、マスク外の情報は失う。'));
  // 15
  const x15 = 0xb4n;
  assert.equal(bit.rank(x15, 5n), 2n); assert.equal(bit.select(x15, 2n), 5n);
  const idx = `<div style="display: grid; grid-template-columns: 120px auto; column-gap: 10px"><span></span><span style="display: inline-flex; gap: 2px; padding: 0 2px">${[7, 6, 5, 4, 3, 2, 1, 0].map(i => `<span style="width: 22px; text-align: center; font-family: ${MONO}; font-size: 12px; color: ${SUB}">${i}</span>`).join('')}</span></div>`;
  const c15 = caseCard(D, '15', '何番目の 1 か、どこにあるか', 'rank / select', idx + [
    bits(`x = ${hex(x15)}`, x15, 8, ones(TINT.gray), '', { lw: 120 }),
    bits('rank(x, 5)', x15, 8, (i, one) => i < 5 ? (one ? TINT.red : { bg: '#fbefed', fg: SUB }) : null, '= 2', { lw: 120 }),
    bits('select(x, 2)', x15, 8, (i, one) => i === 5 ? TINT.red : one ? TINT.gray : null, '= 5', { lw: 120 }),
  ].join('') + say('最下位を位置 0 とする。rank は区間 [0, 5) の 1 の個数、select は 0 から数えて 2 番目の 1 の位置。'));
  // 16
  assert.equal(bit.east(0x81n), 0x02n);
  assert.notEqual((0x81n << 1n) & 0x100n, 0n); // H 列を消さないと H1 が A2 に回り込む
  const S = 17, board = (bx, marks, shadeH) => {
    let s = '';
    for (let rk = 0; rk < 8; rk++) for (let fl = 0; fl < 8; fl++) {
      const i = rk * 8 + fl, x = bx + fl * S, y = 8 + (7 - rk) * S, m = marks[i];
      s += `<rect x="${x}" y="${y}" width="${S - 1}" height="${S - 1}" fill="${m ? m : shadeH && fl === 7 ? '#d5d8dc' : (rk + fl) % 2 ? '#ffffff' : PANEL}" stroke="${RULE}" stroke-width="0.5"></rect>`;
    }
    return s + 'abcdefgh'.split('').map((c, i) => `<text x="${bx + i * S + S / 2 - 0.5}" y="${8 + 8 * S + 14}" text-anchor="middle" style="font-family: ${MONO}; font-size: 11px; fill: ${SUB}">${c}</text>`).join('');
  };
  const before = board(10, { 0: D.color, 7: D.color }, true), after = board(232, { 1: D.color, 8: 'url(#ghost)' }, false);
  const bsvg = `<svg role="img" aria-label="左の盤の A1 と H1 を東へ 1 マス動かすと、右の盤では B1 だけが残る。H 列を消さないと H1 は A2 に回り込む" width="440" height="${8 + 8 * S + 22}" viewBox="0 0 440 ${8 + 8 * S + 22}" style="display: block"><defs><pattern id="ghost" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4 L4 0" stroke="${D.color}" stroke-width="1"></path></pattern></defs>${before}${arrowSvg(170, 8 + 4 * S, 222, 8 + 4 * S)}<text x="196" y="${8 + 4 * S - 10}" text-anchor="middle" style="font-family: ${MONO}; font-size: 12px; fill: ${SUB}">east</text>${after}</svg>`;
  const c16 = caseCard(D, '16', '盤面の駒をまとめて東へ', 'east', bsvg +
    say('A1 = bit 0、H1 = bit 7、A2 = bit 8。0x81（A1 と H1）を東へずらすと B1（0x02）だけ。H 列（灰）を先に消さないと、H1 が斜線の A2 に回り込む。'));
  return page({
    title: '符号・桁配置・索引と盤面　11–16',
    sub: 'ビットの並べ方を変えて、隣り合いや順位を保つ。値は examples/bits.mjs を呼んだ結果',
    body: two([c11, c13, c15, c16], [c12, c14]),
    foot: `紫は符号と桁配置、赤はデータ構造。11・13・14 は全 256 入力で往復を確かめた。式の導出と参照した実装は docs/cases/layout.md にある。`,
  });
}
const arrowSvg = (x1, y1, x2, y2) => `<path d="M ${x1} ${y1} L ${x2 - 8} ${y2}" stroke="${INK}" stroke-width="2"></path><path d="M ${x2} ${y2} L ${x2 - 10} ${y2 - 5} L ${x2 - 10} ${y2 + 5} Z" fill="${INK}"></path>`;

function circuitsFig() {
  const F = FAMILY[5];
  // 17: 各段でビット i が i − d の区間と合成する（d = 1, 2, 4）
  const a = 255n, b = 0n, cin = 1n, sum = bit.add(a, b, cin);
  assert.equal(sum, 256n);
  for (let x = 0n; x < 256n; x++) for (let y = 0n; y < 256n; y += 17n) for (const c of [0n, 1n]) assert.equal(bit.add(x, y, c), x + y + c);
  const carries = ((a + b + cin) ^ a ^ b) >> 1n; // ビット i から i + 1 への桁上げ
  const X = i => 30 + (7 - i) * 42, Y = s => 34 + s * 52;
  let net = '';
  for (let i = 0; i < 8; i++) net += `<path d="M ${X(i)} ${Y(0)} L ${X(i)} ${Y(3) + 10}" stroke="${RULE}" stroke-width="2"></path>`;
  [1, 2, 4].forEach((d, s) => {
    for (let i = d; i < 8; i++) net += `<path d="M ${X(i - d)} ${Y(s)} L ${X(i)} ${Y(s + 1)}" stroke="${F.color}" stroke-width="1.4" stroke-opacity="0.6" fill="none"></path>`;
    for (let i = 0; i < 8; i++) net += i >= d ? `<circle cx="${X(i)}" cy="${Y(s + 1)}" r="6" fill="${F.color}"></circle>` : `<circle cx="${X(i)}" cy="${Y(s + 1)}" r="3.5" fill="#ffffff" stroke="${SUB}" stroke-width="1.2"></circle>`;
    net += `<text x="${X(0) + 24}" y="${Y(s + 1) + 4}" style="font-family: ${SANS}; font-size: 12px; fill: ${SUB}">${d} 離れと合成</text>`;
  });
  for (let i = 0; i < 8; i++) net += `<text x="${X(i)}" y="${Y(0) - 12}" text-anchor="middle" style="font-family: ${MONO}; font-size: 12px; fill: ${SUB}">${i}</text><rect x="${X(i) - 9}" y="${Y(0) - 6}" width="18" height="12" rx="3" fill="${PANEL}" stroke="${SUB}" stroke-width="1"></rect>`;
  const nsvg = `<svg role="img" aria-label="8 ビットの並列プレフィックス。各段でビット i が 1、2、4 離れた下位の区間と生成・伝播を合成し、3 段で全ビットの桁上げがそろう" width="452" height="${Y(3) + 20}" viewBox="0 0 452 ${Y(3) + 20}" style="display: block; flex: none">${net}</svg>`;
  const right = col(2,
    `<div style="margin-bottom: 6px">${mono('G = GH OR (PH AND GL)', 14, INK, 600)}<br>${mono('P = PH AND PL', 14, INK, 600)}</div>`,
    bits('a = 255', a, 8, ones(TINT.gray), '', { lw: 96 }),
    bits('b = 0', b, 8, () => null, '', { lw: 96 }),
    bits('伝播 P', a ^ b, 8, ones(TINT.gray), '全桁 1', { lw: 96 }),
    bits('桁上げ', carries, 8, ones(TINT.gray), '+ c = 1', { lw: 96 }),
    bits('和', sum, 9, ones(TINT.gray), `= ${sum}`, { lw: 96 }),
    say('入力キャリーが 8 桁すべてを通って 256。8 ビットで切ると 0。リップルなら 8 桁を順に待つところを、合成 3 段で求める。'));
  const c17 = caseCard(F, '17', 'キャリーを区間ごとに先読みする', 'add', `<div style="display: flex; gap: 28px; align-items: flex-start">${nsvg}${right}</div>` +
    say('黒丸が生成 G と伝播 P の合成。上位 H と下位 L の順を逆にすると、上位が停止・下位が生成のときに誤る。回路の配置と遅延は再現していない。'), 1000);
  // 18
  const pa = 3n, pb = 3n, cm = bit.clmul(pa, pb);
  assert.deepEqual([cm, pa * pb], [5n, 9n]);
  const c18a = caseCard(F, '18', '桁上がりのない積', 'clmul', [
    bits('a = 3 (x+1)', pa, 5, ones(TINT.gray)),
    bits('a × bit 0', pa, 5, ones(TINT.gray)),
    bits('a × bit 1', pa << 1n, 5, ones(TINT.gray)),
    bits('XOR で足す', cm, 5, ones(TINT.gray), `= ${cm}（x²+1）`),
    bits('整数の和なら', pa * pb, 5, ones({ bg: '#ffffff', fg: SUB }), `= ${pa * pb}`),
  ].join('') + say('b = 3 の立っている位置ごとに a をずらして XOR。桁上がりが無いので 9 ではなく 5。'));
  // CRC3: メッセージ 3 に x³ を掛け、上から 1011 をずらして XOR
  let p = bit.clmul(3n, 8n); const steps = [[`3 × x³`, p, '']];
  for (let d = 7n; d >= 0n; d--) if (p & (8n << d)) { steps.push([`⊕ 1011 ≪ ${d}`, 0b1011n << d, 'xor']); p ^= 0b1011n << d; steps.push(['=', p, '']); }
  assert.equal(p, bit.crc3(3n)); assert.equal(p, 5n);
  const c18b = caseCard(F, '18', '教材用の CRC3', 'crc3',
    steps.map(([lab, v, k], i) => bits(lab, v, 5, k ? ones(TINT.red) : i === steps.length - 1 ? (j => j < 3 ? TINT.gray : null) : () => null, i === steps.length - 1 ? `剰余 ${p}` : '')).join('') +
    say('生成多項式 x³+x+1（1011）。最高次から XOR して、下位 3 ビットが残る。生成多項式や入出力の規約が違う CRC とは値を比べられない。'));
  return page({
    title: '整数の桁上げと GF(2) の積　17–18',
    sub: '桁上げを並列に先読みする加算と、桁上がりを捨てた積。値は examples/bits.mjs を呼んだ結果',
    body: col(32, c17, row(32, c18a, c18b)),
    foot: `17 は 256 × 16 × 2 通りを整数の和と照合した（テストでは 256² × 2）。論理のシミュレーションで、回路としての速さは比べていない。式と参照した実装は docs/cases/circuits.md にある。`,
  });
}

// ---- 7. 文書の地図 ----
function docsFig() {
  const box = (path, what, w = 300, accent = INK) => `<div style="box-sizing: border-box; width: ${w}px; padding: 12px 16px; border-radius: 10px; border: 1px solid ${RULE}; border-left: 4px solid ${accent}; background: #ffffff">${mono(path, 14, accent, 700)}<div style="margin-top: 4px; font-size: 13px; line-height: 20px; color: ${INK}">${what}</div></div>`;
  const arrowR = `<div style="align-self: center; font-size: 22px; color: ${SUB}">→</div>`;
  const colm = (head, ...xs) => col(10, text(head, 13, SUB), ...xs);
  const flow = `<div style="display: flex; gap: 18px; align-items: flex-start">
${colm('入口', box('README.md', '図、18 例の早見表、まず試すコマンド', 280), box('docs/index.md', '18 例の一覧。入出力の幅、選ぶ条件と落とし穴、根拠の例', 280))}
${arrowR}
${colm('例ごとの式と反例', ...[['arithmetic.md', '01–05 乗除算と画素', FAMILY[0].color], ['masks.md', '06–10 集合と並列演算', FAMILY[1].color], ['layout.md', '11–16 桁配置・索引・盤面', FAMILY[3].color], ['circuits.md', '17–18 桁上げと GF(2)', FAMILY[5].color]].map(([f, w, c]) => box('cases/' + f, w, 260, c)))}
${arrowR}
${colm('原典と適用範囲', box('sources/arith.md', '定数除算の定理、TI の原票、乗算列', 280), box('sources/sets.md', '多重集合、ワード内比較、rank / select', 280), box('sources/codes.md', 'Gray・Morton・先読み加算', 280), box('sources/tropf-herzog.md', 'Morton 順の範囲検索。原論文の図9 との照合', 280))}
</div>`;
  const side = row(18,
    box('docs/radix.md', '同じ 6 系統を 3〜7 進で比べる。十進の 5 で割る表、Morton 順の範囲検索、全数照合の記録', 470),
    box('docs/issue-drafts/', '定数除算を 3〜7 進へ広げる Issue の原稿。GitHub には起票していない', 470, FAMILY[4].color));
  const kinds = [['実装', '公開されているコード'], ['報告', '著者が実験や測定を報告したもの'], ['案', '論文・特許の設計、シミュレーション'], ['式', '一般の定義をその基数に当てはめたもの'], ['推定', '実装から導いた上限']];
  const legend = card(col(8, serifH('根拠の書き分け（docs/radix.md の表）'),
    `<div style="display: grid; grid-template-columns: 56px 1fr; column-gap: 12px; row-gap: 4px">${kinds.map(([k, v]) => `${mono(k, 14, INK, 700)}${text(v, 13)}`).join('')}</div>`), 600);
  const open = card(col(8, serifH('確かめていないこと'),
    note('実機の回路の動作（SN74284 の案など）、処理速度、08 の式を使う製品、5〜7 値の物理信号で動く先読み加算器。各資料の末尾に、追うための探索語がある。')), 368);
  return page({
    title: 'この調査の文書の読み方',
    sub: '一覧から例へ、例から原典へ。どの文書も、式・入力・反例と、参照した箇所を対にして書いている',
    body: col(28, flow, side, row(32, legend, open)),
    foot: `コードは examples/bits.mjs、照合は tests/bits.test.mjs。どの文書も node docs/design/work/pdf.mjs で PDF にできる。`,
  });
}

// ---- 8. 02–05 乗除算と画素 ----
function arithFig() {
  const F = FAMILY[0], cut = { bg: '#f7dfdc', fg: '#a52f25' };
  // 02: 素朴に n + h を作ると 9 ビット目が要る
  const n2 = 255n, h = (n2 * 37n) >> 8n, half = (n2 - h) >> 1n, q2 = bit.div7(n2);
  assert.deepEqual([h, half, h + half, q2], [36n, 109n, 145n, 36n]);
  assert.equal(((n2 + h) & 255n) >> 3n, 4n);
  for (let n = 0n; n < 256n; n++) { const hh = (n * 37n) >> 8n; assert.ok(hh <= n && hh + ((n - hh) >> 1n) < 256n); }
  const o9 = { lw: 120 };
  const c02 = caseCard(F, '02', '7 で割る、和をあふれさせない', 'div7', [
    bits('n = 255', n2, 9, () => null, '', o9),
    bits('h = 37n >> 8', h, 9, ones(TINT.blue), `= ${h}`, o9),
    bits('(n − h) >> 1', half, 9, () => null, `= ${half}`, o9),
    bits('h + …', h + half, 9, () => null, `= ${h + half}`, o9),
    bits('>> 2 = 商', q2, 9, ones(TINT.blue), `= ${q2}`, o9),
    bits('素朴な n + h', n2 + h, 9, (i, one) => i === 8 ? cut : null, '切ると 4', o9),
  ].join('') + say('h ≤ n なので、差を半分にしてから足せば 8 ビットに収まる（全 256 入力で確認）。n + h を先に作ると 9 ビット目が切れて 4 になる。'));
  // 03: L は n/7 の小数部分。7 倍した整数部が余り
  const M = ((1n << 64n) + 6n) / 7n, two64 = 2 ** 64;
  const marks = [[7n, 'n = 7'], [100n, 'n = 100'], [6n, 'n = 6']].map(([n, lab]) => {
    const L = (M * n) & ((1n << 64n) - 1n), r = (L * 7n) >> 64n;
    assert.equal(r, bit.mod7(n)); assert.equal(r, n % 7n);
    return { lab, f: Number(L) / two64, r };
  });
  assert.equal((((1n << 64n) - 1n) * 7n).toString(2).length, 67);
  const X0 = 16, SW = 60;
  let bar = '';
  for (let k = 0; k < 7; k++) bar += `<rect x="${X0 + k * SW}" y="44" width="${SW}" height="30" fill="${k % 2 ? '#eef3fa' : '#dbe5f3'}" stroke="#ffffff" stroke-width="2"></rect><text x="${X0 + k * SW + SW / 2}" y="64" text-anchor="middle" style="font-family: ${MONO}; font-size: 14px; font-weight: 600; fill: ${F.color}">${k}</text>`;
  marks.forEach(({ lab, f, r }, j) => {
    const x = X0 + f * 7 * SW, y = 38;
    bar += `<path d="M ${x} ${y} L ${x - 5} ${y - 9} L ${x + 5} ${y - 9} Z" fill="${INK}"></path><text x="${f > 0.8 ? x + 5 : x - 5}" y="${y - 14}" text-anchor="${f > 0.8 ? 'end' : 'start'}" style="font-family: ${MONO}; font-size: 12px; fill: ${INK}">${lab} → ${r}</text>`;
  });
  bar += `<text x="${X0}" y="92" style="font-family: ${MONO}; font-size: 12px; fill: ${SUB}">0</text><text x="${X0 + 7 * SW}" y="92" text-anchor="end" style="font-family: ${MONO}; font-size: 12px; fill: ${SUB}">2^64</text>`;
  const c03 = caseCard(F, '03', '7 の余りを、割らずに直接得る', 'mod7',
    `<div style="margin-bottom: 6px">${mono('M = ⌈2^64 / 7⌉', 14, INK, 600)}<br>${mono('L = M × n の下位 64 ビット', 14, INK, 600)}<br>${mono('余り = 7L >> 64', 14, INK, 600)}</div>` +
    `<svg role="img" aria-label="0 から 2 の 64 乗までを 7 等分した帯。L は n を 7 で割った小数部分にあたり、L が落ちる区間の番号が余りになる。n = 7 は 0、n = 100 は 2、n = 6 は 6" width="444" height="100" viewBox="0 0 444 100" style="display: block">${bar}</svg>` +
    say('L は n ÷ 7 の小数部分を 64 ビットで持つ。7 倍して上位を読むと、L が落ちる区間の番号＝余り。2 回目の積は 67 ビット要る。'));
  // 04
  const n4 = 52n, p4 = bit.times5(n4);
  assert.deepEqual([n4 << 2n, p4, p4 & 255n, bit.times5(255n).toString(2).length], [208n, 260n, 4n, 11]);
  const o11 = { cw: 20, lw: 118 };
  const c04 = caseCard(F, '04', '5 倍はずらして足す', 'times5', [
    bits('n = 52', n4, 11, ones(TINT.blue), '', o11),
    bits('n << 2', n4 << 2n, 11, ones(TINT.blue), '= 208', o11),
    bits('+ n', p4, 11, (i, one) => one ? (i >= 8 ? cut : TINT.blue) : null, `= ${p4}`, o11),
    bits('8 ビットで切る', p4 & 255n, 11, (i, one) => i >= 8 ? { bg: PANEL, fg: '#b3b8bd' } : one ? cut : null, `= ${p4 & 255n}`, o11),
  ].join('') + say('255 × 5 = 1275 は 11 ビット。結果の幅を 8 ビットにすると、52 × 5 は 4 になる。'));
  // 05
  const [a, b] = [200n, 100n], px = bit.pixels(a, b);
  assert.deepEqual([px.saturated, px.average, a | b, a ^ b], [255n, 150n, 236n, 172n]);
  assert.equal(bit.pixels(0n, 1n).average, 1n); // 偶数丸めなら 0
  for (let x = 0n; x < 256n; x++) for (let y = 0n; y < 256n; y++) assert.equal(bit.pixels(x, y).average, (x + y + 1n) / 2n);
  const o5 = { lw: 120 };
  const c05 = caseCard(F, '05', '2 画素の飽和と平均', 'pixels', [
    bits('a = 200', a, 9, () => null, '', o5),
    bits('b = 100', b, 9, () => null, '', o5),
    bits('a + b', a + b, 9, (i, one) => i === 8 ? cut : null, '飽和 255', o5),
    bits('a OR b', a | b, 9, ones(TINT.blue), `= ${a | b}`, o5),
    bits('(a ⊕ b) >> 1', (a ^ b) >> 1n, 9, () => null, `= ${(a ^ b) >> 1n}`, o5),
    bits('差 = 平均', px.average, 9, ones(TINT.blue), `= ${px.average}`, o5),
  ].join('') + say('和を作らないので 9 ビット目が要らない。中点は上に丸める（0 と 1 の平均は 1。偶数丸めなら 0）。全 65,536 組で ⌈(a + b) / 2⌉ と一致。'));
  return page({
    title: '整数の乗除算と画素の丸め　02–05',
    sub: '割り算・掛け算を、掛け算 1 回・シフト・足し算に置き換える。赤は幅からあふれて消えるビット。値は examples/bits.mjs を呼んだ結果',
    body: two([c02, c04], [c03, c05]),
    foot: `01（4 ビットを 5 で割る）は図 1。乗数の導出、通常の実装との比較、参照したコンパイラとライブラリは docs/cases/arithmetic.md にある。命令ごとの処理速度は測っていない。`,
  });
}

// ---- 9. 確かめ方 ----
function checksFig() {
  // tests/bits.test.mjs の samples と同じ列の件数
  const samples = width => {
    const limit = 1n << width; let k = 0;
    for (let x = 1n; x <= limit; x *= 2n) for (const pivot of [x, x - x % 7n]) for (const n of [pivot - 1n, pivot, pivot + 1n]) if (n >= 0n && n < limit) k++;
    return k + 4096;
  };
  const s32 = samples(32n), s64 = samples(64n);
  // Python 版（examples/bits.py）の関数の数とテストの件数を、作図時にファイルと unittest から数える
  const repo = fileURLToPath(new URL('../../../', import.meta.url));
  const pyFns = readFileSync(join(repo, 'examples/bits.py'), 'utf8').match(/^def [a-z]\w*\(/gm).length;
  assert.equal(pyFns, Object.keys(bit).filter(k => typeof bit[k] === 'function').length);
  const pyRun = spawnSync('python', ['-m', 'unittest', 'discover', '-s', 'tests'], { cwd: repo, encoding: 'utf8' });
  assert.equal(pyRun.status, 0, pyRun.stderr);
  const pyTests = +pyRun.stderr.match(/^Ran (\d+) tests?/m)[1];
  assert.match(readFileSync(join(repo, 'tests/test_bits.py'), 'utf8'), /for target in \(0, 44, 255\)/);
  const RECTS = ((16 * 17) / 2) ** 2; // x0 ≤ x1 と y0 ≤ y1 の組（tests/bits.test.mjs の 12 と同じ数え方）
  assert.equal(RECTS, 18496);
  const fmt = n => n.toLocaleString('en-US');
  const ALL = { bg: '#d9efe3', fg: '#2f7d5a', t: '全数' }, SOME = { bg: '#f6e2cf', fg: '#8a4b14', t: '標本' };
  const ROWS = [
    ['01', 'u4', 16, ALL, '整数の除算。乗数の幅 0〜6 も全数'],
    ['02', 'u8', 256, ALL, '整数の除算'],
    ['03', 'u16', 65536, ALL, '% 演算子'],
    ['03', 'u32', s32, SOME, '端・2 の累乗・7 の倍数の前後＋乱数 4,096'],
    ['04–05', 'u8 × u8', 65536, ALL, '和・切り上げ平均'],
    ['06–09', 'u8', 256, ALL, '二進の文字列を走査、総当たり'],
    ['10', 'u16 × u8', 16777216, ALL, '2 バイトの比較'],
    ['11–13', 'u8、4 × 4 ビット', 512, ALL, '反射表、文字列の反転、座標'],
    ['12', '16 × 16 の長方形', RECTS, ALL, '全 256 点を split で戻して選ぶ（mortonRanges）'],
    ['14', 'u8 × マスク u8', 65536, ALL, '文字列で抜き出す'],
    ['15', 'u8 × 位置 0〜8', 2304, ALL, '1 の位置の一覧'],
    ['16', 'u64', s64, SOME, '端・2 の累乗・7 の倍数の前後＋乱数 4,096'],
    ['17–18', 'u8 × u8', 131072, ALL, '整数の和（キャリー 0・1）、XOR で足す積'],
    ['18', 'u8', 256, ALL, '直列の 3 段レジスタ'],
    ['入力検査', '24 関数', 73, ALL, '幅の外・負・BigInt 以外が RangeError'],
  ];
  const tag = k => `<span style="display: inline-block; width: 40px; text-align: center; padding: 1px 0; border-radius: 4px; background: ${k.bg}; color: ${k.fg}; font-size: 12px; font-weight: 700">${k.t}</span>`;
  const cell = (s, extra = '') => `<div style="padding: 6px 0; border-top: 1px solid ${RULE}; ${extra}">${s}</div>`;
  const table = `<div style="display: grid; grid-template-columns: 80px 190px 120px 52px 1fr; column-gap: 14px; align-items: center">
${['例', '入力', '件数', '', '照合の相手'].map(s => `<div style="padding-bottom: 4px">${text(s, 13, SUB)}</div>`).join('')}
${ROWS.map(([no, w, n, k, vs]) => cell(mono(no, 14, INK, 700)) + cell(mono(w, 13, INK)) + cell(mono(fmt(n), 14, INK), 'text-align: right') + cell(tag(k)) + cell(text(vs, 13))).join('\n')}
</div>`;
  const box = (path, what, accent = INK, w = 300) => `<div style="box-sizing: border-box; width: ${w}px; padding: 10px 14px; border-radius: 10px; border: 1px solid ${RULE}; border-left: 4px solid ${accent}; background: #ffffff">${mono(path, 13, accent, 700)}<div style="margin-top: 3px; font-size: 13px; line-height: 19px; color: ${INK}">${what}</div></div>`;
  const ar = `<div style="align-self: center; font-size: 22px; color: ${SUB}">→</div>`;
  const J = FAMILY[0].color, C = FAMILY[3].color, G = FAMILY[1].color, P = FAMILY[2].color;
  const stage = (head, ...xs) => col(10, text(head, 13, SUB), ...xs);
  const flow = `<div style="display: flex; gap: 16px; align-items: flex-start">
${stage('実装', box('examples/bits.mjs', 'JavaScript、BigInt。24 関数', J, 290), box('csharp/BitRadix.cs', 'C# 5、BigInteger。名前は先頭を大文字', C, 290), box('examples/bits.py', `Python 3.10 以上、int。同じ ${pyFns} 関数を snake_case で`, P, 290))}
${ar}
${stage('照合（JavaScript と C# は同じ表）', box('npm test', 'tests/bits.test.mjs を node --test で', J, 290), box('Test-BitRadix.ps1', 'tests/BitRadixTests.cs。dotnet run でも走る（PowerShell 5.1・.NET 8 以降）', C, 290), box('python -m unittest', `tests/test_bits.py の ${pyTests} 件。Python だけで素朴な計算と突き合わせる`, P, 290))}
${ar}
${stage('書き出し', box('build.mjs bit', '図を PNG とキャンバスへ。図の文は assert で確かめる', G, 290), box('pdf.mjs', 'README と docs/ を PDF へ（pandoc・Chrome）', G, 290))}
</div>`;
  return page({
    title: '確かめ方　全数で照合し、広い幅は標本で',
    sub: '短い幅はすべての入力を、素朴な計算（走査・総当たり・直列レジスタ）と突き合わせる。JavaScript と C# は同じ表を使う',
    body: col(28, flow, col(12, card(table), text(`Python 版は表と同じ 18 例を、同じ素朴な計算と照合する。10 は全 16 ビット語 × 対象バイト 0・44・255 に絞り、12 の長方形と 17 の和は全数、03・16 は境界と固定シードの標本。`, 14, SUB))),
    foot: `表の件数は JavaScript と C# が 1 回の実行で呼ぶ入力の組の数（標本は tests/bits.test.mjs の samples と同じ列）。テストが確かめるのは論理の値だけで、実機の回路の動作と処理速度は確かめていない。`,
  });
}

// 08 + 11。同じ 20 配置で、次の行へ移るときに切り替える灯を比較する。
function lampsFig() {
  const { numeric, reflected } = lampOrders(3n);
  const all = Array.from({ length: 64 }, (_, i) => BigInt(i));
  const expected = all.filter(n => bin(n, 6).split('1').length === 4);
  assert.equal(expected.length, 20);
  assert.deepEqual(numeric, expected);
  assert.deepEqual([...reflected].sort((a, b) => Number(a - b)), expected);
  const flips = seq => seq.slice(1).map((v, i) => bit.pop(seq[i] ^ v));
  const counts = [2n, 4n, 6n].map(d => flips(numeric).filter(n => n === d).length);
  assert.deepEqual(counts, [14, 4, 1]);
  assert.deepEqual(flips([...reflected, reflected[0]]), Array(20).fill(2n));
  const blue = '#18548a', green = '#116652', amber = '#984213';
  function column(title, seq, wrap, summary) {
    const rows = seq.map((v, i) => {
      const next = seq[i + 1] ?? (wrap ? seq[0] : null);
      const bits = bin(v, 6);
      const n = next === null ? 0n : bit.pop(v ^ next);
      const marks = [...bits].map((digit, j) => {
        const on = digit === '1';
        const change = next !== null && bin(next, 6)[j] !== digit;
        const color = change ? (on ? amber : green) : SUB;
        const fill = change ? (on ? '#fce4d5' : '#d9efe6') : '#f1f3f5';
        return cellBox(change ? (on ? '−' : '+') : (on ? '●' : '○'), fill, color, 34, 30, 20);
      }).join('');
      const note = next === null ? '停止' : (i === seq.length - 1 ? '先頭へ ' : '') + n + ' 灯';
      return `<div style="display:grid;grid-template-columns:40px 102px 220px 96px;align-items:center;height:35px">
        ${mono(i + 1, 16, SUB)}${mono(bits, 20, INK, 600)}
        <div style="display:flex;gap:2px">${marks}</div>
        <b style="text-align:right;color:${next === null ? SUB : n > 2n ? amber : green};font-size:17px">${note}</b>
      </div>`;
    }).join('');
    return `<div style="width:458px">
      <div style="font-size:22px;color:${wrap ? green : blue};font-weight:700">${title}</div>
      <div style="margin:8px 0 14px;font-size:17px">${summary}</div>
      <div style="display:grid;grid-template-columns:40px 102px 220px 96px;border-block:1px solid ${RULE};padding:8px 0;margin-bottom:5px;color:${SUB}">
        <span>順</span><span>配置</span><span>次の配置への操作</span><span style="text-align:right">切替数</span>
      </div>${rows}</div>`;
  }
  return page({
    title: '6 灯のうち 3 灯を点ける　同じ 20 配置を二つの順で比べる',
    sub: '左端が上位ビット。各行の配置から次の配置へ、＋ は点ける、− は消す。● は点灯のまま、○ は消灯のまま。',
    body: `<div style="display:flex;justify-content:space-between">
      ${column('08　数値順', numeric, false, `19 回の移動　2 灯 × ${counts[0]}　4 灯 × ${counts[1]}　6 灯 × ${counts[2]}`)}
      ${column('11　反射 Gray 順から 3 灯だけを残す', reflected, true, '先頭への復帰を含む 20 回とも 2 灯を切り替える')}
    </div>`,
    foot: '点灯数を保って別の配置に移るには、少なくとも 1 灯を消し、1 灯を点ける。左右の列はそれぞれ上から下へ読む。',
  });
}

export const figures = {
  BitLamps: { title: '6 灯のうち 3 灯を点ける', png: 'lamps.png', get html() { return lampsFig(); } },
  BitDivide: { title: '4 ビットを 5 で割る　商と余り', png: 'divide.png', get html() { return divideFig(); } },
  BitMap: { title: 'ビット演算の 6 系統 18 例', png: 'map.png', get html() { return mapFig(); } },
  BitRadix: { title: '十進の 5 で割る、2〜7 進', png: 'radix.png', get html() { return radixFig(); } },
  BitMasks: { title: '集合とワード内の並列演算 06–10', png: 'masks.png', get html() { return masksFig(); } },
  BitLayout: { title: '符号・桁配置・索引と盤面 11–16', png: 'layout.png', get html() { return layoutFig(); } },
  BitCircuits: { title: '整数の桁上げと GF(2) の積 17–18', png: 'circuits.png', get html() { return circuitsFig(); } },
  BitArith: { title: '整数の乗除算と画素の丸め 02–05', png: 'arith.png', get html() { return arithFig(); } },
  BitChecks: { title: '確かめ方 全数照合と標本', png: 'checks.png', get html() { return checksFig(); } },
  BitDocs: { title: 'この調査の文書の読み方', png: 'docs.png', get html() { return docsFig(); } },
};
