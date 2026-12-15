// node docs/design/work/pdf.mjs [マークダウン...]
// マークダウンを PDF にする: pandoc で HTML に変換 → 図と同じ書体と色の CSS で包む → build.mjs と同じ Chrome で印刷する。
// 引数が無ければ、人が読むための文書（下の docs）をすべて組む。出力は docs/design/work/out/pdf/（Git には入れない）。
// pandoc と Chrome の場所が違うときは、環境変数 PANDOC・CHROME で指定する。
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SANS, SERIF, MONO, INK, SUB, PANEL, RULE } from './lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..', '..');
const REPO = 'https://github.com/radiann-kswg/bit-logic-cheatsheat/blob/main/';
const docs = ['README.md', 'docs/index.md', 'docs/radix.md', ...['arithmetic', 'masks', 'layout', 'circuits'].map(f => `docs/cases/${f}.md`),
  ...['arith', 'sets', 'codes', 'tropf-herzog'].map(f => `docs/sources/${f}.md`), 'docs/issue-drafts/high-digits-division-radix-3-to-7.md', 'docs/design/images/README.md'];
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const localPandoc = join(process.env.LOCALAPPDATA ?? '', 'Pandoc', 'pandoc.exe');
const PANDOC = process.env.PANDOC ?? (existsSync(localPandoc) ? localPandoc : 'pandoc');
const out = join(here, 'out', 'pdf');
mkdirSync(out, { recursive: true });

const css = `
@page { size: A4; margin: 18mm 16mm 20mm; }
html { font-family: ${SANS}; color: ${INK}; font-size: 10pt; line-height: 1.7; }
body { margin: 0; }
h1, h2, h3, h4 { font-family: ${SERIF}; font-weight: 600; line-height: 1.4; }
summary, h2, h3, h4 { break-after: avoid; break-inside: avoid; }
h1 { font-size: 20pt; margin: 0 0 4mm; padding-bottom: 3mm; border-bottom: 1px solid ${RULE}; }
h2 { font-size: 14pt; margin: 9mm 0 3mm; }
h3, h4 { font-size: 11.5pt; margin: 6mm 0 2mm; }
p, ul, ol { margin: 0 0 3mm; }
a { color: ${INK}; text-decoration-color: ${RULE}; }
code { font-family: ${MONO}; font-size: 0.92em; background: ${PANEL}; padding: 0 0.25em; border-radius: 3px; }
pre { background: ${PANEL}; border-radius: 6px; padding: 3mm 4mm; white-space: pre-wrap; break-inside: avoid; }
pre code { background: none; padding: 0; }
table { border-collapse: collapse; margin: 0 0 4mm; font-size: 9pt; break-inside: avoid; }
th, td { border: 1px solid ${RULE}; padding: 1.2mm 2.2mm; vertical-align: top; }
th { background: ${PANEL}; text-align: left; }
th:first-child, td:first-child { white-space: nowrap; }
tr { break-inside: avoid; }
img { display: block; max-width: 100%; margin: 3mm 0 5mm; break-inside: avoid; }
details { margin: 0; }
summary { font-family: ${SERIF}; font-size: 14pt; font-weight: 600; margin: 9mm 0 3mm; list-style: none; }
summary::-webkit-details-marker { display: none; }
blockquote { margin: 0 0 3mm; padding-left: 4mm; border-left: 3px solid ${RULE}; color: ${SUB}; }
.src { margin-top: 10mm; padding-top: 3mm; border-top: 1px solid ${RULE}; font-size: 8.5pt; color: ${SUB}; }
`;

for (const doc of process.argv.slice(2).length ? process.argv.slice(2) : docs) {
  const file = resolve(root, doc), rel = relative(root, file).split('\\').join('/');
  const md = readFileSync(file, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''); // SKILL.md の前付けは除く
  let html = execFileSync(PANDOC, ['-f', 'gfm', '-t', 'html5'], { input: md, encoding: 'utf8' });
  html = html
    .replace(/<details>/g, '<details open>') // 畳んだ章は開いて印刷する
    // 画像はそのファイルからの相対パスのまま。ほかの文書へのリンクは GitHub の頁に向ける
    .replace(/href="(?![a-z]+:|#)([^"#]*)(#[^"]*)?"/g, (_, p, hash = '') => `href="${REPO}${posix.normalize(posix.join(posix.dirname(rel), p))}${hash}"`);
  const title = (md.match(/^# (.+)$/m) ?? [, rel])[1];
  const page = `<!doctype html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>${title}</title>\n<base href="${pathToFileURL(file).href}">\n<style>${css}</style>\n</head>\n<body>\n${html}\n<p class="src">bit-logic-cheatsheat — ${rel}</p>\n</body>\n</html>\n`;
  const name = rel.replace(/\.md$/, '').replace(/\//g, '_');
  const tmp = join(out, `${name}.html`), pdf = join(out, `${name}.pdf`);
  writeFileSync(tmp, page);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, pathToFileURL(tmp).href], { stdio: 'ignore' });
  console.log(rel, '->', relative(root, pdf).split('\\').join('/'));
}
