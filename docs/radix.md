# 3〜7進の応用例を6系統で比べる

[二値18例の一覧](index.md) ｜ [固定除算だけの Issue 原稿](issue-drafts/high-digits-division-radix-3-to-7.md)

同じ「4」でも、4を底にした整数、4種類の文字、4分木、4段階の信号は異なる。本調査では5リポジトリの `cheatsheat/` に同じ原理を各基数で独立に実装した。**全デモは二値 CPU 上の JavaScript**。下表は関連する原典の到達点で、各デモがそのまま製品に使われているという意味はない。確認日は 2026-12-14（JST）。

## 5基数 × 6系統

見出しのリンクから各行の原典・節・関数・探索語を読める。**実装**は公開コード、**報告**は著者による実験、**案**は論文・特許の設計やシミュレーション、**式**は一般定義の適用、**推定**は実装から導いた上限を示す。「上位読み」は全行で [一般の整数分母に対する定理1・2](sources/arith.md) に基づく本調査の設定。表内の乗算器の資料はその計算に関係する先行例である。

| b・デモ | [整数乗除算](sources/arith.md) | [集合](sources/sets.md) | [ワード内並列](sources/sets.md) | [Gray・Morton](sources/codes.md) | [データ構造](sources/sets.md) | [先読み加算](sources/codes.md) |
|---|---|---|---|---|---|---|
| 3 [trit-logic](https://github.com/radiann-kswg/trit-logic/tree/main/cheatsheat) | 案・Zhao §V-A 非負3進乗算 | 式・Girish §2 上限2 | 実装・Jones `bct_to_bin`、2ビット | 式・Bouyuklieva 表1、Dick §2.3、x+3y | 報告・Fischer §4.1、3記号 LOUDS | 案・Jones §5.2、Bocharov §3.2 |
| 4 [quadit-logic](https://github.com/radiann-kswg/quadit-logic/tree/main/cheatsheat) | 案・Etiemble §III-A、表IIに不整合 | 式・同 §2 上限3 | 実装・BWA `__occ_aux` | 式・同 表2、Dick §2.3、x+4y | 報告・Gottlieb 表2、4記号 rank | 案・Borgström §4.1 機能モデル |
| 5 [quint-logic](https://github.com/radiann-kswg/quint-logic/tree/main/cheatsheat) | 案・Lablans [0097] 1桁の定数倍 | 式・同 §2 上限4 | 報告・Gottlieb Listing 1、3ビット面 | 式・同 定理2、Dick §2.3、x+5y | 報告・同 表2、5記号 rank | 式・Weinberger 節D、s=4 で伝播 |
| 6 [sext-logic](https://github.com/radiann-kswg/sext-logic/tree/main/cheatsheat) | 実装・swixknife `__mul__` と `__divmod__` | 式・同 §2 上限5 | 実装・AWFM 表1、AVX2 | 式・同 定理2、Dick §2.3、x+6y | 実装・qwt `QWT256`、6記号4分岐 | 式・同 節D、s=5 で伝播 |
| 7 [sept-logic](https://github.com/radiann-kswg/sept-logic/tree/main/cheatsheat) | 案・Ho §3.3、冗長な9種の桁 | 式・同 §2 上限6 | 報告・Boothby §4.2、法7のビット面 | 式・同 定理2、Dick §2.3、x+7y | 推定・SeqAn3 `fm_index.hpp`、最大7記号 | 式・同 節D、s=6 で伝播 |

- 集合は要素別の個数とその総数を扱う。上限を b−1 にした補集合は [Girish・John §2](sources/sets.md)、共通部分と差には同資料に挙げた CPython Counter の実装例もある。専用ハードは未確認。
- 比較は [Vigna §4](sources/sets.md) を参考に1レーンにガードを1ビット足した独自例。既存のビット面による照合とは格納順が異なる。
- 反射列には [SageMath の product](sources/codes.md) という一般実装もある。Morton 型の格子は Dick の整数写像を座標に使った本調査の一般化。3桁 Gray の両端では奇数基数なら3桁、偶数基数なら1桁が変わる。各差は b−1。
- デモの `index` は b 記号の出現位置を持ち、木を使わない。`trie` は [TrieST の Node と keysWithPrefix](https://github.com/kevin-wayne/algs4/blob/master/src/main/java/edu/princeton/cs/algs4/TrieST.java#L47-L162) を参考に、最大 b 分岐で接頭辞の出現数を記録する。どちらも媒体は二値。圧縮 wavelet tree との比較は [Ferragina ほか §3](sources/sets.md) を参照。
- 先読みは通常桁の2項和と1ビットのキャリーが対象。論理シミュレーションで比較した。上表の「案」には三値・四値回路の検討が含まれる。5〜7値の物理信号を使う先読み加算器の実測と、各基数で同じ定数除算を採用した製品は未確認。

## 十進の5を同じ入力幅条件で割る

入力は各デモの全範囲を維持し、除数を十進の5にそろえる。反復は k=0 から始め、毎回 `x=ceil(b^k/5)` で全入力を検査する。表はこの選び方で初めて補正なしに成功した k。W は最大積の桁数。全数を十進で記す。

![十進の 5 で割る、2〜7 進の比較。各基数の乗数と落とす桁数、n = 4 と n = 5 の積の桁を並べ、上位の桁が商になることを示す](design/images/radix.png)

| b | 入力桁数 | 最大値 | x | k | W | 操作 |
|---:|---:|---:|---:|---:|---:|---|
| 2 | 4 | 15 | 13 | 6 | 8 | 定数倍して上位を読む |
| 3 | 3 | 26 | 49 | 5 | 7 | 定数倍して上位を読む |
| 4 | 2 | 15 | 13 | 3 | 4 | 定数倍して上位を読む |
| 5 | 2 | 24 | 1 | 1 | 2 | 1桁落とすだけ |
| 6 | 2 | 35 | 44 | 3 | 5 | 定数倍して上位を読む |
| 7 | 2 | 48 | 10 | 2 | 4 | 定数倍して上位を読む |

5進の主例は乗算が必要になる ÷3 にした。2進と4進は 2⁶=4³ のため同じ乗数13を使い、落とす桁数だけが変わる。

## 全数照合の記録

各リンク先のリポジトリ直下で以下を実行する。桁境界は各 README にあり、デモも 0、最大値、商が変わる全組を表示する。計算式、登録した定数、上位・下位の分割、誤商の反例を検査した。

```sh
node cheatsheat/examples/demo.mjs
node --test cheatsheat/tests/radix.test.mjs
```

| b | 主例の入力数 | 多重集合の個数対 | 3レーンの比較対 | 3桁 Gray 語 | 2桁座標の組 | rank/select の列（空を含む） | 3桁加算 × キャリー | テスト |
|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 3 | 27 | 9 | 729 | 27 | 81 | 28 | 1458 | 11/11 |
| 4 | 16 | 16 | 4096 | 64 | 256 | 65 | 8192 | 11/11 |
| 5 | 25 | 25 | 15625 | 125 | 625 | 126 | 31250 | 11/11 |
| 6 | 36 | 36 | 46656 | 216 | 1296 | 217 | 93312 | 11/11 |
| 7 | 49 | 49 | 117649 | 343 | 2401 | 344 | 235298 | 11/11 |

Node.js v24.16.0、2026-12-14。共通原理の検査数で、独立した先行研究の本数ではない。全3桁の計数列は複製を列挙して総数を比較。トライは3桁全語と重複のある別集合で長さ0〜3の全接頭辞を調べた。加算はリップルと BigInt 整数和、Gray は再帰生成、Morton は区画番号の式、記号列は線形走査を比較対象にした。

## 次に確かめる資料

1. [Er の反射 Gray 論文](https://doi.org/10.1109/TC.1984.5009360) と [Morton 報告書の書誌](https://books.google.com/books/about/A_Computer_Oriented_Geodetic_Data_Base_a.html?id=9FFdHAAACAAJ) は本文未確認。用語と桁順を照合する。
2. [乗算の原典](sources/arith.md) の4進の表と5進の可逆性の記述は整数計算と矛盾する箇所がある。訂正・別版を確認する。
3. [記号列の原典](sources/sets.md) の7記号 select の実測、[回路資料](sources/codes.md) の5〜7値の物理信号について、各資料末尾の探索語から追跡する。
