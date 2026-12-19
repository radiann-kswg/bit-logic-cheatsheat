// キャンバスの project/canvas.json に、bit-logic-cheatsheat の 3 頁（README の図・18 例の図・確かめ方）と図の枠を書き足す。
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

// 頁ごとに 1 段で並べる。枠の名前は bit.mjs の figures のキー
const PAGES = [
  { id: 'bit-logic', name: 'README の図', boards: ['BitDivide', 'BitMap', 'BitRadix', 'BitDocs'] },
  { id: 'bit-cases', name: '18 例の図', boards: ['BitArith', 'BitMasks', 'BitLayout', 'BitCircuits', 'BitLamps'] },
  { id: 'bit-checks', name: '確かめ方', boards: ['BitChecks'] },
];
const W = 1128, GAP_X = 80;
const ours = [];
for (const p of PAGES) {
  const page = index.pages.find(q => q.id === p.id);
  if (page) page.name = p.name; else index.pages.push({ id: p.id, name: p.name });
  p.boards.forEach((n, i) => {
    if (!sizes[n]) throw new Error(`sizes.json に ${n} が無い。先に node build.mjs bit`);
    const key = `${n}.dc.html`, old = index.boards[key];
    // 同じ頁の中で人が動かした枠は位置を保つ。頁が変わった枠は並べ直す
    const at = old?.page === p.id ? { x: old.x, y: old.y } : { x: i * (W + GAP_X), y: 0 };
    index.boards[key] = { ...old, ...at, w: W, h: sizes[n].h, title: sizes[n].title, page: p.id };
    ours.push(key);
  });
}
index.order = [...index.order.filter(k => !ours.includes(k)), ...ours];
writeFileSync(dst, JSON.stringify(index, null, 1));
console.log(`${ours.length} boards on ${PAGES.length} pages -> ${dst}`);
