# 二値の応用例を選ぶ

[実行方法](../README.md) ｜ [計算式](../examples/bits.mjs) ｜ [テスト](../tests/bits.test.mjs) ｜ [3〜7進の比較](radix.md)

入力はすべて符号なし。u8 は8ビット、u32 は32ビットのように読む。表中の幅はデモの契約であり、参照先の実装幅と一致するとは限らない。範囲検索の原典は 2026-12-15、ほかは 2026-12-14 に確認。各行のリンク先に式、入力、通常の実装との比較、反例と参照箇所がある。

![ビット演算の 6 系統 18 例。各例に入出力の幅と、examples/bits.mjs を呼んだ結果の例を添える](design/images/map.png)

| 例 | 系統と用途 | 入力 → 出力 | 選ぶ条件・落とし穴 | 根拠の例 |
|---:|---|---|---|---|
| 01 | [整数の乗除算・5で割る](cases/arithmetic.md#case-01) | u4 → u2 | 積を8ビット確保 | LLVM・TI 原票 |
| 02 | [整数の乗除算・7で割る](cases/arithmetic.md#case-02) | u8 → u8以内 | 補正の中間和があふれない順に計算 | libdivide |
| 03 | [整数の乗除算・7で割った余り](cases/arithmetic.md#case-03) | u32 → 0〜6 | 商が不要で上位積が取れる | fastmod |
| 04 | [整数の乗除算・5倍の位置](cases/arithmetic.md#case-04) | u8 → u11 | 幅を先に広げる | GCC・RISC-V Zba |
| 05 | [整数の乗除算・画素の飽和と平均](cases/arithmetic.md#case-05) | u8 × 2 → 各u8 | 上限と中点の規約を決める | RISC-V V |
| 06 | [集合とマスク・最下位の1](cases/masks.md#case-06) | u8 → マスクと残り | 疎な集合を列挙、空集合に注意 | Stockfish |
| 07 | [集合とマスク・CLZ / CTZ](cases/masks.md#case-07) | u8 → 0〜8 | 0の結果と命令幅を合わせる | RISC-V Zbb |
| 08 | [集合とマスク・同じ個数の次値](cases/masks.md#case-08) | u8 → u8 または null | 0と最後の組合せを除外 | Anderson、製品採用未確認 |
| 09 | [ワード内の並列演算・SWAR popcount](cases/masks.md#case-09) | u8 → 0〜8 | 区画を広げて小計を保持 | CPython |
| 10 | [ワード内の並列演算・区切り文字](cases/masks.md#case-10) | u16 と u8 → 真偽 | 位置マスクと存在判定を区別 | glibc |
| 11 | [符号と桁配置・Gray 往復](cases/layout.md#case-11) | u8 ↔ u8 | 順位が連続する位置 | Gray 特許・SymPy |
| 12 | [符号と桁配置・Morton 順](cases/layout.md#case-12) | 座標 u4 × 2 ↔ u8、対角の 2 点 → u8 の区間列 | 長方形の両隅のキーの間に範囲外の点が入る | libmorton、[Tropf・Herzog](sources/tropf-herzog.md) |
| 13 | [符号と桁配置・ビット反転](cases/layout.md#case-13) | u8 → u8 | 先頭ゼロを含めて反転 | RISC-V brev8 |
| 14 | [符号と桁配置・抽出と分配](cases/layout.md#case-14) | u8 とマスク → u8 | マスク外の情報は戻らない | Clang・BMI2 |
| 15 | [データ構造・索引の rank / select](cases/layout.md#case-15) | u8 と位置または順位 → 個数または位置 | 半開区間、0始まり | SDSL-lite・Vigna |
| 16 | [データ構造・盤面の東隣](cases/layout.md#case-16) | u64 → u64 | 行端での回り込みを除く | Stockfish |
| 17 | [回路・並列プレフィックス](cases/circuits.md#case-17) | u8 × 2 とキャリー → u9 | 2項、生成・伝播の順序を保つ | Brent・Kung、Yosys |
| 18 | [回路・桁上がりなし積と CRC](cases/circuits.md#case-18) | u8 × 2 → u15、CRC は u8 → u3 | GF(2) の係数で XOR する | RISC-V Zbc、Linux |

## 検証範囲

[Python 版](../examples/bits.py)は 18 例を[標準ライブラリのテスト](../tests/test_bits.py)で照合する。12 は全 18,496 長方形、17 は全 256² × 2 入力を検査する。10 は全 16 ビット語に対して対象バイト 0・44・255 を調べ、03 と 16 は境界と固定シードの標本を使う。

JavaScript 版では 13 件のテストで 18 例と [08・11 を組み合わせた 3 灯固定の比較](cases/layout.md#fixed-weight)を照合する。例えば 10 は16ビット全語 × 256文字、12 は 16×16 の全 18,496 長方形、17 は 256² × 2、18 は 256² の積と全256メッセージ。03 の32ビットと 16 の64ビットは標本検査。08 は作者の公開例を確認し、同じ手順を使う製品は未確認。ビット行列の転置、符号付き除算、特定 CPU 向けの命令選択や処理時間の比較は含めていない。

[整数の乗除算の原典](sources/arith.md)、[多重集合・ワード内比較・rank / select](sources/sets.md)、[反射 Gray 符号・Morton 順序・桁上げ先読み](sources/codes.md) に資料の適用条件を記載した。
