# 閲覧用の図

README と docs/ の各文書の図です。作図スクリプトで HTML を組み立て、PNG に書き出しました。同じ図を Claude Design のキャンバス「[bit-logic-cheatsheat README 図解](https://claude.ai/artifact/VGhZQr1KgdCFt7z9okWiAk)」にも置いています。キャンバスは 3 頁に分けています。「README の図」に図 1〜3・7、「18 例の図」に図 8・4〜6（例の番号順）、「確かめ方」に図 9 です。

- 正本ではありません。内容の正本は下の表の「対応する箇所」です。食い違ったら正本を正とし、図を直します。
- 図の中の値と例は、作図時に `examples/bits.mjs` を実行して得た値です。図に書いた言い切りの文（「0〜15 の全入力で一致する」「7n >> 5 は n = 14 で外れる」「k は全入力で商が合う最小の桁数」など）は、作図スクリプトの `assert` で確かめています。確かめに失敗すると図は書き出されません。
- 図を直すときは、作図スクリプトを直して書き出し直します。PNG を画像編集で直しません。

| 図 | ファイル | アートボード | 内容 | 対応する箇所 |
|---|---|---|---|---|
| 1 | `divide.png` | BitDivide | 0〜15 に 13 を掛けた 8 ビットの積を左 2・右 6 ビットに分け、左が商、右が余りの材料 L。L × 5 の二度目の積（全域で 9 ビット）の左 3 ビットが余りになることを、n = 7 の流れと 16 行の表で色分けして示す（商＝紺・L＝淡い琥珀・余り＝濃い琥珀）。成り立つ理由と、幅を変えると破れる 4 つの例 | `README.md`「4 ビットを 5 で割る」、`docs/cases/arithmetic.md` 01 |
| 2 | `map.png` | BitMap | 6 系統 18 例。各例の入出力の幅と、`examples/bits.mjs` を呼んだ結果 | `README.md`「18 例の早見表」、`docs/index.md` |
| 3 | `radix.png` | BitRadix | 十進の 5 で割るときの、2〜7 進の乗数・落とす桁数と、n = 4・5 の積の桁 | `README.md`「3〜7 進との比較」、`docs/radix.md`「十進の5を同じ入力幅条件で割る」 |
| 4 | `masks.png` | BitMasks | 06〜10 を 8 ビット（10 は 16 ビット）のマスで。最下位の 1、CLZ と CTZ、同じ個数の次の組合せ（全 56 通り）、区画ごとの popcount、区切り文字の検出 | `README.md`「集合とマスク」、`docs/cases/masks.md` |
| 5 | `layout.png` | BitLayout | 11〜16。Gray と二進の変化するビット、Morton 順の 4×4 格子と長方形の範囲検索（x・y が 1〜2 の 4 マスは 3・6・9・12、間の 6 個は範囲外。2〜7 進の各軸 b−1〜b の比較）、3 段のビット反転、抽出と分配、rank と select、盤面の東ずらし | `README.md`「符号と桁配置」、`docs/cases/layout.md` |
| 6 | `circuits.png` | BitCircuits | 17〜18。8 ビットの並列プレフィックスの網と 255 + 0 + 1、桁上がりのない積 3 × 3 = 5、CRC3 の剰余 | `README.md`「回路」、`docs/cases/circuits.md` |
| 7 | `docs.png` | BitDocs | 文書の読み方。README と一覧から cases/ の 4 文書、sources/ の 4 文書へたどる流れ、根拠の書き分け、確かめていないこと | `README.md`「出典と確かめた範囲」 |
| 8 | `arith.png` | BitArith | 02〜05 をマスで。div7 で和を 8 ビットに収める手順と素朴な n + h のあふれ、mod7 の区間読み、times5 の幅、pixels の飽和と平均 | `README.md`「整数の乗除算」、`docs/cases/arithmetic.md` 02〜05 |
| 9 | `checks.png` | BitChecks | 実装・照合・書き出しの流れ（JavaScript・C#・Python）と、例ごとの入力の幅・照合件数・全数か標本か（24 関数、例 12 の長方形 18,496 通り、入力検査 73 通り）。Python 版の照合範囲（10 は対象バイト 0・44・255） | `README.md`「テストと図」、`tests/`、`examples/bits.py` |
| 10 | `lamps.png` | BitLamps | 6 灯で 3 灯を点ける 20 配置。数値順と最小切替順を並べ、次に点ける灯と消す灯を ＋・− で示す | `docs/cases/layout.md`「08 と 11」、`examples/lamps.mjs` |

図 10 は 2026-12-19 にローカルで生成した。キャンバスには未反映。単独での再生成には `node docs/design/work/build.mjs bit BitLamps` を使う。

書き出し: 2026-12-14。2026-12-15 に図 5・7・9 を範囲検索 `mortonRanges` の追加に合わせて書き出し直しました。図 5 の 3〜7 進の数は、兄弟リポジトリ（同じ `MultiValuedLogic/` の下の trit・quadit・quint・sext・sept-logic）の `cheatsheat/examples/radix.mjs` を作図時に実行して数えます。2026-12-17 に図 9 へ Python 版（`examples/bits.py`・`tests/test_bits.py`）を足しました。関数の数とテストの件数は、作図時に `examples/bits.py` を読み、`python -m unittest` を走らせて数えます。

## 図の直し方

作図スクリプトは `docs/design/work/` にあります。Node.js 18 以上と Google Chrome、図 9 には Python 3.10 以上が要ります（Chrome の場所が既定と違うときは環境変数 `CHROME` で指定します）。

```sh
node docs/design/work/build.mjs bit            # 10 枚すべて
node docs/design/work/build.mjs bit BitDivide  # 1 枚だけ
```

| ファイル | 役割 |
|---|---|
| `work/bit.mjs` | 10 枚の図の定義。`examples/bits.mjs` を実行して値を作り、図の文を `assert` で確かめる |
| `work/lib.mjs` | 図の共通部品（書体、カード）。兄弟リポジトリと同じもの |
| `work/build.mjs` | 高さを測り、PNG を 1.5 倍の解像度で撮って `docs/design/images/` へ写す。キャンバス用の `.dc.html` を `work/canvas/` に、撮影用の HTML を `work/out/bit/` に書く（どちらも Git には入れない） |
| `work/canvas-index.mjs` | キャンバスの索引 `project/canvas.json` の 3 頁（id は bit-logic・bit-cases・bit-checks）に、図の枠を書き足す。頁の割り当ては先頭の PAGES |

## 図の約束

- 商の色は 0 が灰、1 が青、2 が緑、3 が橙です。太い縦線の左が読む桁（商）、右が落とす桁です。色だけに頼らず、どのマスにも数字を書きます。
- 図 2・4〜8 の系統の色は、整数の乗除算が青、集合とマスクが緑、ワード内の並列演算が橙、符号と桁配置が紫、データ構造が赤、回路が灰です。
- 文字は図の幅 1128 px に対して 16 px 以上です（GitHub の本文幅 830 px で約 12 px）。小さい指定は `bit.mjs` の `page` で 16 px に上げます。
- 書体は見出しが明朝（Noto Serif JP）、本文がゴシック（BIZ UDP ゴシック）、コードが等幅です。
