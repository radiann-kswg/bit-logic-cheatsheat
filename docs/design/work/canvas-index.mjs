// キャンバスの project/canvas.json に、bit-logic-cheatsheat の頁と図の枠を書き足す。
// 使い方: node canvas-index.mjs <読み出した canvas.json> <書き出し先の canvas.json>
// 図の高さは out/bit/sizes.json（node build.mjs bit が書く）から取る。ほかの頁の枠には触れない。
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , src, dst] = process.argv;
if (!src || !dst) throw new Error('usage: node canvas-index.mjs <in canvas.json> <out canvas.json>');
const here = dirname(fileURLToPath(import.meta.url));
const sizes = JSON.parse(readFileSync(join(here, 'out', 'bit', 'sizes.json'), 'utf8'));
const index = JSON.parse(readFileSync(src, 'utf8'));

// 枠の名前（キャンバスの枠の上に出る）。README の順に横へ並べる
const titles = { BitDivide: '4 ビットを 5 で割る', BitMap: 'ビット演算の 6 系統 18 例', BitRadix: '十進の 5 で割る、2〜7 進' };
const PAGE = 'bit-logic', W = 1128, GAP_X = 80;
if (!index.pages.some(p => p.id === PAGE)) index.pages.push({ id: PAGE, name: 'bit-logic-cheatsheat' });
Object.keys(titles).forEach((n, i) => {
  if (!sizes[n]) throw new Error(`sizes.json に ${n} が無い。先に node build.mjs bit`);
  const key = `${n}.dc.html`, old = index.boards[key];
  // 人がキャンバス上で動かした枠は位置を保ち、高さと名前だけ更新する
  index.boards[key] = { ...(old ?? { x: i * (W + GAP_X), y: 0 }), w: W, h: sizes[n].h, title: titles[n], page: PAGE };
  if (!index.order.includes(key)) index.order.push(key);
});
writeFileSync(dst, JSON.stringify(index, null, 1));
console.log(`${Object.keys(titles).length} boards on page ${PAGE} -> ${dst}`);
