# 2値の定数除算を3〜7進の上位桁読みへ拡張（検証）

## 背景と対象

符号なし4ビットの 0〜15 を5で割る商は、13倍した8ビット積の上位2ビットで求まる。この方法で、基数ごとに何桁の積が必要か、どこまで入力を広げられるかを調べる。目的は各リポジトリで再現できる例を残すこと。

通常の非負桁 0〜b−1 の位取り表記、切り捨て、正の固定除数を扱う。符号付き・平衡桁、真理値演算、体や環の商、1-hot の直接乗算、加算補正を要する方式、製品への採用判断は対象外。既存 API と CI は変更しない。

## 例と予想される反例

n は 0〜N。w は入力の桁数、W は積の桁数。x を掛け、下位 k 桁を落とす。表の数値は十進。反例では入力と積の幅を広げ、x と k は固定する。右端は k を1小さくし、乗数を切り上げ直したときの最初の失敗。

| b | w | N | 除数 y | 乗数 x | k | W | Ne / B | 初めて外れる n、得た商→正解 | k−1 の誤商発生 n |
|---:|---:|---:|---:|---:|---:|---:|---:|:---|---:|
| 2 | 4 | 15 | 5 | 13 | 6 | 8 | 15 / 64 | 64、13→12 | 14 |
| 3 | 3 | 26 | 2 | 14 | 3 | 6 | 26 / 27 | 27、14→13 | 9 |
| 4 | 2 | 15 | 5 | 13 | 3 | 4 | 15 / 64 | 64、13→12 | 4 |
| 5 | 2 | 24 | 3 | 42 | 3 | 5 | 24 / 125 | 125、42→41 | 14 |
| 6 | 2 | 35 | 5 | 44 | 3 | 5 | 140 / 216 | 54、11→10 | 9 |
| 7 | 2 | 48 | 5 | 10 | 2 | 4 | 48 / 49 | 49、10→9 | 4 |

以下では各行の除数・入力・乗数・積をその行の基数で記す。`│` の左側が商。先頭ゼロも W の一部。

| b | y | n=y−1 | n=y |
|---:|---:|---|---|
| 2 | 101 | `100 × 1101 = 00│110100` | `101 × 1101 = 01│000001` |
| 3 | 2 | `1 × 112 = 000│112` | `2 × 112 = 001│001` |
| 4 | 11 | `10 × 31 = 0│310` | `11 × 31 = 1│001` |
| 5 | 3 | `2 × 132 = 00│314` | `3 × 132 = 01│001` |
| 6 | 5 | `4 × 112 = 00│452` | `5 × 112 = 01│004` |
| 7 | 5 | `4 × 13 = 00│55` | `5 × 13 = 01│01` |

## 証明

`B=b^k`、`x=ceil(B/y)`、`e=xy−B`。積は丸めず、`Nx < b^W` とする。

```text
n = qy + r,  0 ≤ r < y
nx/B = n/y + ne/(yB) = q + (r + ne/B)/y
```

`Ne < B` なら `r+ne/B < y` なので整数部は q。商については十分条件であり、満たさない場合も同じ k で全数を調べる。例えば N=15, y=10, B=64, x=7 なら Ne=90 でも商は全件正しい。n=11 で下位積から余りを直接読むと 2 となり、正解の 1 と異なる。商の一致と直接余りの一致は別々に判定する。

## 配置と適用可否

| 親からの相対パス | 本体との関係 |
|---|---|
| [bit-logic-cheatsheat/](https://github.com/radiann-kswg/bit-logic-cheatsheat) | `examples/bits.mjs` の div5 が基準 |
| [trit-logic/cheatsheat/](https://github.com/radiann-kswg/trit-logic/tree/main/cheatsheat) | K₃ の真理値と 0〜2 の整数桁を分離 |
| [quadit-logic/cheatsheat/](https://github.com/radiann-kswg/quadit-logic/tree/main/cheatsheat) | 法4の積と GF(4) の演算を使わず全幅積を保持 |
| [quint-logic/cheatsheat/](https://github.com/radiann-kswg/quint-logic/tree/main/cheatsheat) | 法5の逆元による商を使わず ÷3 を検証 |
| [sext-logic/cheatsheat/](https://github.com/radiann-kswg/sext-logic/tree/main/cheatsheat) | 法6の単元に限られる divide と切り捨てを分離 |
| [sept-logic/cheatsheat/](https://github.com/radiann-kswg/sept-logic/tree/main/cheatsheat) | 法7の商と整数の ÷5 を区別 |

5件とも `cheatsheat/examples/radix.mjs` で独立に検証できる。個別の API 追加は不要。

## 再現と受け入れ条件

各リポジトリ直下で Node.js 24 を使用する。

```sh
# 2進
node examples/demo.mjs
node --test tests/bits.test.mjs

# 3〜7進の各リポジトリ
node cheatsheat/examples/demo.mjs
node --test cheatsheat/tests/radix.test.mjs
```

- [ ] 6行計169入力で上位 W−k 桁が BigInt の整数商と一致する。
- [ ] 先頭ゼロを含む全桁、0、N、範囲内の各 qy−1 と qy の境界を照合する。
- [ ] 範囲外で最初にずれる n と k−1 の失敗を再現する。
- [ ] [共通の ÷5 比較](https://github.com/radiann-kswg/bit-logic-cheatsheat/blob/main/docs/radix.md) で5進だけが乗数1となることを確認する。
- [ ] 本体の演算と既存テストを維持し、物理回路の実証と区別する。

## 参照

- [Granlund・Montgomery §4](https://gmplib.org/~tege/divcnst-pldi94.pdf#page=3) の二進の上位積。
- [Lemire・Bartlett・Kaser §§4.1–4.2](https://arxiv.org/pdf/2012.12369v3#page=6) の一般分母での商と余りの条件。
- [実装と回路資料の確認範囲](https://github.com/radiann-kswg/bit-logic-cheatsheat/blob/main/docs/sources/arith.md)。
