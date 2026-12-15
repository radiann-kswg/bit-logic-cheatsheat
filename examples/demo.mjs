import * as bit from './bits.mjs';

console.log('01  n(十進)  積(上位│下位)  商');
for (let n = 0n; n < 16n; n++) {
  const product = (13n * n).toString(2).padStart(8, '0');
  console.log(`    ${n}  ${product.slice(0, 2)}│${product.slice(2)}  ${bit.div5(n)}`);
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
