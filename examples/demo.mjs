import * as bit from './bits.mjs';
import { lampOrders } from './lamps.mjs';

const ink = (color, text) => process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${color}m${text}\x1b[0m` : text;
console.log('01  左が商、右の 6 ビット L を 5 倍した積の左が余り');
console.log('     n  n×13       L×5         商  余り');
for (let n = 0n; n < 16n; n++) {
  const p = 13n * n;
  const product = p.toString(2).padStart(8, '0');
  const second = (p & 63n) * 5n;
  const bits = second.toString(2).padStart(9, '0');
  const first = `${ink(36, product.slice(0, 2))}│${ink(33, product.slice(2))}`;
  const next = `${ink(33, bits.slice(0, 3))}│${bits.slice(3)}`;
  console.log(`    ${String(n).padStart(2)}  ${first}  ${next}  ${p >> 6n}   ${second >> 6n}`);
}
console.log('02  ÷7', bit.div7(209n));
console.log('03  %7', bit.mod7(100n));
console.log('04  ×5', bit.times5(52n));
console.log('05  飽和・平均', bit.pixels(250n, 11n));
console.log('06  最下位の1', bit.lowest(44n));
console.log('07  両端の0', bit.zeros(40n));
console.log('08  次の組合せ', bit.next(7n));
console.log('09  1の個数', bit.pop(0xb4n));
console.log('10  区切り', bit.hasByte(0x412cn, 0x2cn));
console.log('11  Gray と復号', bit.gray(7n), bit.ungray(4n));
const { numeric, reflected } = lampOrders(3n);
const lights = x => x.toString(2).padStart(6, '0');
const changes = words => words.slice(1).map((x, i) => bit.pop(x ^ words[i]));
console.log('08 + 11　6 灯中 3 灯を点灯');
console.log('    数値順', numeric.map(lights).join(' → '), 'で停止');
console.log('    切替数', changes(numeric).join(' '));
const cycle = [...reflected, reflected[0]];
console.log('    最小切替順', cycle.map(lights).join(' → '), 'へ復帰');
console.log('    切替数', changes(cycle).join(' '));
console.log('12  Morton と復元', bit.morton(3n, 2n), bit.split(13n));
const ranges = bit.mortonRanges(1n, 1n, 2n, 2n);
const span = ranges.at(-1)[1] - ranges[0][0] + 1n;
console.log('    Morton 2×2', ranges.map(([lo]) => lo.toString(2).padStart(4, '0')).join(' → '));
console.log(`    十進 ${ranges.map(([lo]) => lo).join(' → ')}　両端込み ${span} 個、範囲内 4 個、範囲外 ${span - 4n} 個`);
// 図9は y が最下位。原図の x と y を交換する。
console.log('    図9 の長方形', bit.mortonRanges(5n, 3n, 10n, 5n).map(([lo, hi]) => `[${lo},${hi}]`).join(' '));
console.log('13  反転', bit.reverse(0x16n).toString(16));
console.log('14  抽出と配置', bit.gather(0xaan, 0x36n), bit.scatter(9n, 0x36n));
console.log('15  rank, select', bit.rank(0xb4n, 5n), bit.select(0xb4n, 2n));
console.log('16  東へ', bit.east(0x81n));
console.log('17  先読み和', bit.add(255n, 0n, 1n));
console.log('18  GF(2) 積と CRC', bit.clmul(3n, 3n), bit.crc3(3n));
