# bit-logic-cheatsheat
2進論理の高度拡張プラグイン / Cheat Code for Bit(2-Vavue) Logic Extension

## ビット演算の応用例を試す

**4ビットの数を5で割る**とき、13倍した積の左2ビットがそのまま商になる。積を8ビットで書けば、4 と 5 の境目が見える。

```text
4 × 13 = 00│110100  →  0
5 × 13 = 01│000001  →  1
```

この規則は 0〜15 の全入力で使える。13 と 6 桁という選び方、幅を変えると破れる場所は [01 上位積による除算](docs/cases/arithmetic.md) にまとめた。

| 読みたいこと | 入口 |
|---|---|
| 目的に合う手法と使える幅を探す | [二値の6系統18例](docs/index.md) |
| 同じ手法を3〜7進に変える | [5基数 × 6系統の比較と照合件数](docs/radix.md) |
| 乗数・積幅・切り出し位置を確かめる | [固定除算の検証案（Issue 下書き）](docs/issue-drafts/high-digits-division-radix-3-to-7.md) |
| 出典の該当箇所を調べる | [整数と TI 乗算器](docs/sources/arith.md) · [集合と索引](docs/sources/sets.md) · [符号と加算器](docs/sources/codes.md) |

## 手元で動かす

Node.js v24.16.0 で検証。追加のパッケージは不要。リポジトリ直下で実行する。

```sh
node examples/demo.mjs
node --test tests/bits.test.mjs
```

[デモ](examples/demo.mjs) は18例を一覧と同じ番号で表示する。[計算式](examples/bits.mjs) は BigInt を使う。出力の末尾の `n` は JavaScript の BigInt を示す。[差分テスト](tests/bits.test.mjs) は短い入力を全数照合し、広い入力には端・2の累乗・7の倍数付近と固定シード52の乱数4096件を使う。

## 3〜7進を試す

各リポジトリの `cheatsheat/` に、桁の読み方・全境界の表・独立したコード・テストを収録した。

3進 [trit-logic](https://github.com/radiann-kswg/trit-logic/tree/main/cheatsheat) ｜ 4進 [quadit-logic](https://github.com/radiann-kswg/quadit-logic/tree/main/cheatsheat) ｜ 5進 [quint-logic](https://github.com/radiann-kswg/quint-logic/tree/main/cheatsheat) ｜ 6進 [sext-logic](https://github.com/radiann-kswg/sext-logic/tree/main/cheatsheat) ｜ 7進 [sept-logic](https://github.com/radiann-kswg/sept-logic/tree/main/cheatsheat)

2026-12-14 確認。論文・特許の提案、公開実装、ここで作成したデモを分けて記載する。実機での回路動作・速度は未検証。
