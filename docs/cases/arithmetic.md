# 01–05　整数の乗除算と画素の丸め

[一覧](../index.md) · [再現コード](../../examples/bits.mjs) · [差分テスト](../../tests/bits.test.mjs)

全例の出典確認日　2026-12-14（JST）。コードは本調査の独立例。入力は符号なし整数、右シフトはゼロ埋め、整数除算は切り捨て。対象 ISA による速度差は未測定。

<a id="case-01"></a>

## 01　4ビットの入力を5で割る `div5`

0 番から始め、5 個ずつに区切ったグループの番号を求める。0〜15 に対して **8ビットの積の左2ビット** だけでよい。通常の整数除算を `(13×n) >> 6` に置き換える。13×5 は 64 より 1 大きい。誤差は最大 15/(5×64) で、次の整数までの最小の隙間 1/5 に届かない。

| n | 入力 × 乗数 = 上位│下位（二進） | 商 | 余り |
|---:|:---|---:|---:|
| 0 | `0000 × 1101 = 00│000000` | 0 | 0 |
| 4 | `0100 × 1101 = 00│110100` | 0 | 4 |
| 5 | `0101 × 1101 = 01│000001` | 1 | 0 |
| 9 | `1001 × 1101 = 01│110101` | 1 | 4 |
| 10 | `1010 × 1101 = 10│000010` | 2 | 0 |
| 14 | `1110 × 1101 = 10│110110` | 2 | 4 |
| 15 | `1111 × 1101 = 11│000011` | 3 | 0 |

4×13 は 0x34、5×13 は 0x41。下位4ビットだけ保存すると 0x41 の 1 しか残らない。積を拡幅しても n=64 では 13 となり、正解 12 とずれる。

- 実装は [LLVM 20.1.8 `UnsignedDivisionByConstantInfo::get`](https://github.com/llvm/llvm-project/blob/llvmorg-20.1.8/llvm/lib/Support/DivisionByConstantInfo.cpp#L73-L155) の乗数と後シフトを参照。RISC-V M の [Multiplication Operations](https://github.com/riscv/riscv-isa-manual/blob/main/src/unpriv/m-st-ext.adoc) に符号なし上位語 `MULHU` がある。ここでは語境界と切り出し位置が異なるので、十分な幅の通常積をシフトする。
- 回路案は [TI 原票と読み出し条件](../sources/arith.md) を参照。SN74284N の Y7:Y6 が対象。出力はプルアップ等が要る構成で、LED の直結も実機での除算も未検証。

<a id="case-02"></a>

## 02　8ビットの入力を7で割る `div7`

8ビットの乗数だけで済ませようと `147×n >> 10` とすると 209 で 30 になり、正解は 29。精度を上げて `ceil(2048/7)=293` を使うと 9 ビットが要る。293 を 256+37 に分けて上位語 h を求める。

```text
h = (37×n) >> 8
q = (h + ((n−h) >> 1)) >> 2
```

37×n は16ビットに収まる。209 で h=30、補正後は 119、商は 29。`floor((n+h)/8)` と同じだが、255+36 は8ビットを超える。差を半分にしてから足せば中間値は n 以下。高位積だけの場合より減算・シフト・加算を要する。

[Granlund・Montgomery §4、図4.2](https://gmplib.org/~tege/divcnst-pldi94.pdf#page=4) と [libdivide の `libdivide_u32_do_raw`](https://github.com/ridiculousfish/libdivide/blob/master/libdivide.h) の `LIBDIVIDE_ADD_MARKER` 分岐を参照。ここでの 8 ビット定数は縮小例。

<a id="case-03"></a>

## 03　商を作らず余りを得る `mod7`

32ビットの n を7個の箱に循環配置する。定数 `M=ceil(2^64/7)` は一度だけ用意し、`L=(M×n) mod 2^64`、`r=(7L) >> 64`。100 は 2 番の箱に入る。誤差係数 `7M−2^64=5` に対して `5(2^32−1)<2^64` が成立する。

最初の積は下位64ビットだけを保存し、**2回目の積は最大67ビット**を確保する。2回目も64ビットに丸めると右シフト後は常に0。商も使うなら通常の `n−7q` で済む。上位積がなければ多倍長化の費用が生じる。

[著者らの fastmod `computeM_u32` と `fastmod_u32`](https://github.com/lemire/fastmod/blob/1f3f5dc81e561a9b02a19a59cd577aa413799c96/include/fastmod.h#L201-L220) と [論文の条件・反例](../sources/arith.md) を参照。

<a id="case-04"></a>

## 04　5倍のオフセットを作る `times5`

5バイトごとのレコードの先頭を `(n << 2) + n` で求める。8ビットの n に対して結果は最大1275、11ビットを用意する。52 番は 260。8ビットに狭めると 4 になる。

一般乗算1回とシフト・加算を比較できる。[RISC-V Zba の `sh2add`](https://docs.riscv.org/reference/isa/v20260120/unpriv/b-st-ext.html) は両入力を同じ値にするとこの計算を1命令で表す。XLEN であふれないことが条件。[GCC `synth_mult` ほか](../sources/arith.md) は乗算列の費用を比較する。

<a id="case-05"></a>

## 05　2画素を合成する `pixels`

各8ビットの輝度 a,b を加算するとき、白飛びを上限で止めるなら `min(a+b,255)`、同じ重みで混ぜるなら `(a OR b)−((a XOR b) >> 1)`。後者は共通の1と異なる1を分けて平均し、中点を上に丸める。250 と 11 なら飽和値は 255、平均は 131。

飽和の比較には9ビットの和かキャリーフラグが必要。8ビットで先に折り返すと 5 になる。平均の式は拡幅を省けるが、拡幅可能なら `(a+b+1) >> 1` の方が直接的。偶数丸めとは 0 と 1 の平均で分かれる。

[RISC-V V の Vector Single-Width Saturating / Averaging Add and Subtract と vxrm](https://github.com/riscv/riscv-v-spec/blob/master/v-spec.adoc) は `vsaddu`、`vaaddu` と `rnu` を規定する。確認したのは結果の規約。上記の OR 式は本調査での等価変形。
