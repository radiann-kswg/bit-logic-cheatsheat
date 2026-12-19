# bit-logic-cheatsheat

**ビット演算の応用 18 例を、式・入力例・破れる境界・出典つきで集めた早見集です。割り算を掛け算に置き換える、立っているビットを数える、座標を 1 本のキーにまとめる、といった手法を 6 系統に分けています。**

2 進論理の高度拡張 / Cheat Code for Bit (2-Value) Logic Extension。同じ手法を 3〜7 進に移した例は、[trit-logic](https://github.com/radiann-kswg/trit-logic/tree/main/cheatsheat)・[quadit-logic](https://github.com/radiann-kswg/quadit-logic/tree/main/cheatsheat)・[quint-logic](https://github.com/radiann-kswg/quint-logic/tree/main/cheatsheat)・[sext-logic](https://github.com/radiann-kswg/sext-logic/tree/main/cheatsheat)・[sept-logic](https://github.com/radiann-kswg/sept-logic/tree/main/cheatsheat) の `cheatsheat/` にあります。

## まず試す

Node.js 24 で確かめました。追加のパッケージは要りません。リポジトリの直下で実行します。

```sh
node examples/demo.mjs          # 18 例を番号順に表示
npm test                        # 素朴な計算との差分テスト（node --test tests/bits.test.mjs と同じ）
```

```js
import { div5, pop, gray, morton } from './examples/bits.mjs';
div5(14n);         // 2n: (13 × 14) >> 6
pop(0xb4n);        // 4n: 10110100 の 1 の個数
gray(7n);          // 4n: 7 → 8 の変化が 1 ビットになる
morton(3n, 2n);    // 13n: x を偶数位置、y を奇数位置に散らす
```

JavaScript 版の計算はすべて BigInt です（出力の末尾の `n` は BigInt の印）。幅を外れた入力は `RangeError` になります。npm のパッケージではなく、読むための独立した例です。

同じ 24 関数の C# 版を [csharp/BitRadix.cs](csharp/BitRadix.cs)（`RadianN.Cheatsheat.BitRadix`、値は `System.Numerics.BigInteger`）に置きました。Unity・.NET・Windows PowerShell 5.1 の `Add-Type` のどれでも通る C# 5 で書いた見本で、パッケージにはしていません。名前は JS の先頭を大文字にしたもの（`div5` → `Div5`）で、幅を外れた入力は `ArgumentOutOfRangeException` になります。

[Python 3.10 以上の例](examples/bits.py)も同じ 24 関数を収録しています。リポジトリ直下でそのまま試せます。

```python
from examples import bits

assert bits.div5(14) == 2
assert bits.pixels(250, 11).saturated == 255
assert bits.morton_ranges(1, 1, 2, 2) == [(3, 3), (6, 6), (9, 9), (12, 12)]
```

## 4 ビットを 5 で割る

![4 ビットを 5 で割る。n = 7 では 7 × 13 = 01│011011 の左 2 ビットが商 1、右 6 ビットが余りの材料 L で、011011₂ × 101₂ = 010│000111 の左 3 ビットが余り 2。下に 0〜15 の全 16 行を同じ色分けで並べ、右に、成り立つ理由と、幅を変えると破れる 4 つの例](docs/design/images/divide.png)

- 0〜15 の n に 13 を掛け、8 ビットの積の **左 2 ビット** を読むと、`n / 5` の商になります。`(13 × n) >> 6` で割り算 1 回を置き換えます。
- 13 × 5 = 65 = 64 + 1 なので、ずれは n/320 だけです。n ≤ 15 ならそのずれは商が変わる隙間 1/5 に届きません。乗数を 7、落とす桁を 5 に減らすと n = 14 で、入力を 4 ビットより広げると n = 64 で外れます。
- [余りは右の 6 ビットから](docs/cases/arithmetic.md#case-01)求められます。`7 × 13 = 01│011011₂` の左が商 1。右を 5 倍すると `10│000111₂` で、左が余り 2 です。[2〜7 進で読み比べる](docs/radix.md#fixed-divmod)

## 18 例の早見表

![ビット演算の 6 系統 18 例。整数の乗除算（01〜05）、集合とマスク（06〜08）、ワード内の並列演算（09〜10）、符号と桁配置（11〜14）、データ構造（15〜16）、回路（17〜18）の各例に、入出力の幅と、examples/bits.mjs を呼んだ結果の例を添える](docs/design/images/map.png)

| 読みたいこと | 入口 |
|---|---|
| 目的に合う手法と、使える幅を探す | [二値の 6 系統 18 例](docs/index.md) |
| 同じ手法を 3〜7 進に移す | [5 基数 × 6 系統の比較と照合件数](docs/radix.md) |
| 乗数・積の幅・切り出し位置を確かめる | [商を読む条件と余りまで求める条件](docs/sources/arith.md#商を読む条件と余りまで求める条件) |
| 出典の該当箇所を調べる | [整数の乗除算の原典](docs/sources/arith.md) · [多重集合・ワード内比較・rank / select](docs/sources/sets.md) · [反射 Gray 符号・Morton 順序・桁上げ先読み](docs/sources/codes.md) · [Morton 順の範囲検索](docs/sources/tropf-herzog.md) |

## 詳しく

式の導出、通常の実装との比較、反例、出典の該当箇所は、各章の末尾のリンク先にあります。

<details>
<summary><b>整数の乗除算（01〜05）</b>　割らずに割る、掛けずに掛ける、画素の飽和と平均</summary>

| 例 | すること | 式 | 落とし穴 |
|---:|---|---|---|
| 01 | u4 を 5 で割る `div5` | `(13n) >> 6` | 積は 8 ビット要る。4 ビットに切ると商が消える |
| 02 | u8 を 7 で割る `div7` | `h = (37n) >> 8`、`(h + ((n − h) >> 1)) >> 2` | `(n + h) >> 3` は 8 ビットの和があふれる（n = 255 で 4） |
| 03 | u32 の 7 の余り `mod7` | `L = (M × n) mod 2⁶⁴`、`(7L) >> 64` | 2 回目の積は 67 ビット要る |
| 04 | 5 倍 `times5` | `(n << 2) + n` | 結果は 11 ビット。8 ビットでは 52 × 5 が 4 になる |
| 05 | 2 画素の飽和と平均 `pixels` | `min(a + b, 255)`、`(a OR b) − ((a XOR b) >> 1)` | 平均は中点を上に丸める。0 と 1 の平均が 1 になり、偶数丸め（0）と分かれる |

![02〜05 の例をビットのマスで示す。7 で割るときに和を 8 ビットに収める手順、7 の余りを区間の番号として読む帯、5 倍の結果が 8 ビットからあふれる様子、2 画素の飽和と、和を作らない平均](docs/design/images/arith.png)

詳しくは [docs/cases/arithmetic.md](docs/cases/arithmetic.md)。出典は [LLVM・Granlund と Montgomery・libdivide・fastmod・GCC・RISC-V](docs/sources/arith.md#二進の原論文と実装)。

</details>

<details>
<summary><b>集合とマスク（06〜08）</b>　最下位の 1、両端の 0、同じ個数の次の組合せ</summary>

| 例 | すること | 式 | 落とし穴 |
|---:|---|---|---|
| 06 | 最下位の 1 を取り出し、消す `lowest` | `x & −x`、`x & (x − 1)` | 0 では両方 0 |
| 07 | CLZ と CTZ `zeros` | 右へ 1・2・4 ずらして OR で埋め、`8 − pop` | 0 では両方 8。命令の幅（XLEN）と合わせる |
| 08 | 同じ個数の次の値 `next` | `c = x & −x`、`r = x + c`、`r OR (((r XOR x) >> 2) / c)` | 0 と最後の組合せ（11100000₂ など）は `null` |

![06〜10 の例をビットのマスで示す。最下位の 1 の取り出し、両端の 0 の数え方、同じ個数の次の組合せ、2・4・8 ビットの区画で足す popcount、2 バイトの区切り文字の検出](docs/design/images/masks.png)

詳しくは [docs/cases/masks.md](docs/cases/masks.md)。08 は作者の公開例までを確かめ、同じ式を使う製品は確かめていません。

</details>

<details>
<summary><b>ワード内の並列演算（09〜10）</b>　SWAR の popcount、区切り文字の検出</summary>

| 例 | すること | 式 | 落とし穴 |
|---:|---|---|---|
| 09 | 1 の個数 `pop` | 2 → 4 → 8 ビットの区画で小計を足す | 最後のマスクを外すと 0xFF が 0x48 になる |
| 10 | 2 バイトに区切り文字があるか `hasByte` | `z = w XOR (c × 0x0101)`、`((z − 0x0101) & ~z & 0x8080) ≠ 0` | **あるかどうかだけ**に使う。位置のマスクは借りで誤る（0x0100 → 0x8080） |

09 と 10 をビットのマスで追った図は、1 つ上の節「集合とマスク」の図の左下（09）と右下（10）にあります。

詳しくは [docs/cases/masks.md](docs/cases/masks.md)。出典は [CPython・glibc・Vigna](docs/sources/sets.md#二値編の実装を確認する箇所)。

</details>

<details>
<summary><b>符号と桁配置（11〜14）</b>　Gray 符号、Morton 順、ビット反転、抽出と分配</summary>

| 例 | すること | 式 | 落とし穴 |
|---:|---|---|---|
| 11 | Gray 符号の往復 `gray`・`ungray` | `n XOR (n >> 1)`、復号は 1・2・4 ずらした XOR | 順位が 2 以上離れると保証は無い（0 と 2 は 2 ビット違う） |
| 12 | Morton 順のキーと範囲検索 `morton`・`split`・`mortonRanges` | x を 0x55、y を 0xAA の位置に散らす | キーが連続しても格子で隣とは限らない（3 → 4 は (1,1) → (2,0)） |
| 13 | ビット反転 `reverse` | (1, 0x55)・(2, 0x33)・(4, 0x0F) の 3 段で交換 | 先頭の 0 も幅に含める |
| 14 | 抽出と分配 `gather`・`scatter` | マスクの 1 を下から順に詰める・配る | マスクの外の情報は戻らない |

![11〜16 の例。二進と Gray 符号の変化するビット、4×4 の格子の Morton 順と長方形の範囲検索（x と y が 1〜2 の 4 マスは 3・6・9・12、間の 6 個は範囲外）、3 段のビット反転、マスクによる抽出と分配、rank と select、盤面を東へずらすときの H 列の扱い](docs/design/images/layout.png)

[長方形の範囲検索](docs/cases/layout.md#case-12) では、x と y がともに 1〜2 の 4 マスを選ぶと、3〜12 の 10 個のうち 6 個が範囲外です。残る番号は 3、6、9、12 です。[Tropf・Herzog の図9](docs/sources/tropf-herzog.md) も同じ関数で確かめられます。

[6 灯のうち 3 灯を点ける 20 配置](docs/cases/layout.md#fixed-weight)で、08 の数値順と 11 の反射 Gray 順から選ぶ方法を比べます。数値順では一度に 6 灯が切り替わるところがあります。最小切替順なら、先頭へ戻るときも 2 灯です。[3〜7 進で桁和を保つ例](docs/radix.md#fixed-sum)もあります。

詳しくは [docs/cases/layout.md](docs/cases/layout.md)。出典は [Gray の特許・SymPy・libmorton・Clang の BMI2](docs/sources/codes.md)。

</details>

<details>
<summary><b>データ構造（15〜16）</b>　rank と select、ビットボード</summary>

| 例 | すること | 式 | 落とし穴 |
|---:|---|---|---|
| 15 | 1 の順位と位置 `rank`・`select` | `pop(x & ((1 << i) − 1))`、k 回消してから CTZ | rank は半開区間 [0, i)、select は 0 始まり。SDSL-lite の select は 1 始まり |
| 16 | 盤面を東へずらす `east` | `(B & 0x7F7F7F7F7F7F7F7F) << 1` | H 列を消さないと次の段の A 列へ回り込む |

15 の rank と select、16 の H 列の扱いを示した図は、1 つ上の節「符号と桁配置」の図の下段にあります。

詳しくは [docs/cases/layout.md](docs/cases/layout.md)。出典は [SDSL-lite・Vigna・Stockfish](docs/sources/sets.md#二値編の実装を確認する箇所)。

</details>

<details>
<summary><b>回路（17〜18）</b>　桁上げの先読み、桁上がりの無い積と CRC</summary>

| 例 | すること | 式 | 落とし穴 |
|---:|---|---|---|
| 17 | 並列プレフィックス加算 `add` | `G = GH OR (PH AND GL)`、`P = PH AND PL` を 1 → 2 → 4 → 8 ビットへ | 上位と下位を入れ替えて合成すると誤る |
| 18 | GF(2) の積と CRC `clmul`・`crc3` | 立っている位置ごとに `a << i` を XOR | 3 × 3 は整数なら 9、GF(2) では 5。CRC の規約が違えば値は比べられない |

![17〜18 の例。8 ビットの並列プレフィックスで 1・2・4 離れた区間と合成する網と 255 + 0 + 1 の桁上げ、3 × 3 の桁上がりのない積が 5 になること、CRC3 の剰余の求め方](docs/design/images/circuits.png)

詳しくは [docs/cases/circuits.md](docs/cases/circuits.md)。出典は [Brent と Kung・Yosys・RISC-V Zbc・Linux](docs/sources/codes.md)。デモは論理のシミュレーションで、通常の加算命令より速いとはいえません。

</details>

<details>
<summary><b>3〜7 進との比較</b>　同じ「上位を読む」割り算、Morton 順の範囲検索、5 基数 × 6 系統</summary>

![十進の 5 で割る、2〜7 進の比較。各基数の入力桁数、乗数、落とす桁数と、n = 4 と n = 5 の積をその基数の桁で並べ、上位の桁が商 0 から 1 に変わることを示す](docs/design/images/radix.png)

- 各基数で乗数 x = ⌈bᵏ / 5⌉ を掛け、下位 k 桁を落とします。5 進だけは 5 が基数そのものなので、乗数 1 で 1 桁落とすだけです。2 進と 4 進は 2⁶ = 4³ なので、同じ乗数 13 を使います。
- [地図の 4 マスを Morton 順で探す例](docs/radix.md#morton-range)では、三進の区画の角をまたぐと、両隅の番号の間に範囲外の 25 個が入ります。
- 6 系統それぞれの 3〜7 進版と、原典の到達点（実装・報告・案・式・推定の別）は [docs/radix.md](docs/radix.md) にあります。各例は二値の CPU で動く JavaScript・C#・Python で、3〜7 値の物理信号で動かしたものではありません。
- 各基数で同じ割り算を検証する作業は、[Issue の下書き](docs/issue-drafts/high-digits-division-radix-3-to-7.md) にまとめました（まだ起票していません）。

</details>

<details>
<summary><b>出典と確かめた範囲</b>　実装・論文・特許の区別、未確認の点</summary>

![この調査の文書の読み方。README と docs/index.md から cases/ の 4 文書、sources/ の 4 文書へたどる流れと、radix.md・Issue の原稿、根拠の種類、確かめていないこと](docs/design/images/docs.png)

- 範囲検索の出典は 2026-12-15 に、ほかの出典は 2026-12-14 に確かめました。公開されている実装（コンパイラ・ライブラリ・命令セット）、論文や特許の提案、ここで作った例を分けて書いています。
- 確かめていないこと:
  - 実機での回路の動作と処理速度。SN74284 の Y7:Y6 から商を読む案（01）は資料から組み立てた実験案です。
  - 08 の式を使う製品。
  - 3〜7 値の物理信号で動く先読み加算器や定数除算器、各基数で同じ定数除算を採用した製品。
  - [Er の反射 Gray 符号の論文](https://doi.org/10.1109/TC.1984.5009360) の本文と、[Morton の報告書](https://books.google.com/books/about/A_Computer_Oriented_Geodetic_Data_Base_a.html?id=9FFdHAAACAAJ) の本文（書誌だけ確認）。
- 資料の中で整数計算と食い違う箇所（四値乗算器の論文の表 II、五値の特許の「非可逆」の記述、BCT の掲載コードのシフト量）は、[docs/sources/](docs/sources/) の各表に書きました。

</details>

<details>
<summary><b>テストと図</b>　確かめ方、図の作り方、PDF</summary>

![確かめ方。JavaScript と C# の実装を同じ表で照合し、Python 版を素朴な計算と照合し、図と PDF を書き出す流れと、例ごとの入力の幅、照合の件数、全数か標本か、照合の相手](docs/design/images/checks.png)

- Python は `python -m unittest discover -s tests` で[検証](tests/test_bits.py)します。名前は `has_byte`・`morton_ranges` のように書き、`int` 以外（`bool` を含む）は `TypeError`、範囲外は `ValueError` になります。`next` で次の値がなければ `None` を返します。
- テスト: `npm test`（中身は `node --test tests/bits.test.mjs`。依存パッケージは無く、`npm install` は要りません。CI は無いので手元で実行します）。短い幅は全入力を、素朴な計算（文字列の走査、総当たり、直列の CRC レジスタなど）と照合します。32 ビットの 03 と 64 ビットの 16 は、端・2 の累乗・7 の倍数の前後と、固定シード 52 の乱数 4096 件の標本です。
- C# 版のテスト: `powershell -NoProfile -File tests/Test-BitRadix.ps1`（Windows PowerShell 5.1 の `Add-Type`）か、`dotnet run --project tests/BitRadix.Tests.csproj`（.NET 8 以降）。どちらも [tests/BitRadixTests.cs](tests/BitRadixTests.cs) を使い、JS のテストと同じ全数照合と入力検査を行います（約 1,757 万回の照合）。
- 図: 作図スクリプト（`docs/design/work/`）で書き出した PNG です。同じ図を Claude Design のキャンバスにも置いています。図の値は `examples/bits.mjs` の実行結果です。図の一覧と作り方は [docs/design/images/README.md](docs/design/images/README.md) にあります。
- PDF: `node docs/design/work/pdf.mjs` で、README と docs/ の文書を 1 本ずつ PDF にします（pandoc と Google Chrome が要ります）。出力先は `docs/design/work/out/pdf/` で、Git には入れません。

</details>

## ライセンス

[MIT License](LICENSE)。`SOUL.md`（開発時の会話のペルソナ）だけは MIT License の対象外で、条件は [ROLEPLAY-LICENSE.md](ROLEPLAY-LICENSE.md) にあります。
