// 08 と 11 を組み合わせたデモ。どちらの列にも先頭の再掲は含めない。
import { next, pop, gray } from './bits.mjs';

export function lampOrders(weight) {
  if (typeof weight !== 'bigint' || weight < 0n || weight > 6n) throw new RangeError('weight');
  const numeric = [], reflected = [];
  // next は 8 ビット用。6 灯の範囲を出たところでも止める。
  for (let x = (1n << weight) - 1n; x !== null && x < 64n; x = next(x)) numeric.push(x);
  for (let i = 0n; i < 64n; i++) {
    const word = gray(i);
    if (pop(word) === weight) reflected.push(word);
  }
  return { numeric, reflected };
}
