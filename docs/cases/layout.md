# 11–16　符号・桁配置・索引と盤面

[一覧](../index.md) · [再現コード](../../examples/bits.mjs) · [差分テスト](../../tests/bits.test.mjs)

出典確認日　3 灯固定は 2026-12-19、範囲検索は 2026-12-15、ほかは 2026-12-14（JST）。コードは本調査の独立例。入力は符号なし整数、右シフトはゼロ埋め、整数除算は切り捨て。対象 ISA による速度差は未測定。

![11〜16 の例。二進と Gray 符号の変化するビット、4×4 の格子の Morton 順と長方形の範囲検索（x と y が 1〜2 の 4 マスは 3・6・9・12、間の 6 個は範囲外）、3 段のビット反転、マスクによる抽出と分配、rank と select、盤面を東へずらすときの H 列の扱い](../design/images/layout.png)

<a id="case-11"></a>

## 11　隣り合う位置を1ビットの変化で表す `gray` / `ungray`

8ビットの位置 n を `g=n XOR (n >> 1)` に写す。7→8 は二進で 00000111→00001000 だが、Gray では 00000100→00001100。復号は g に対し右へ 1,2,4 ビットずらした自分自身との XOR を順にとる。変換表が要らず、両端 255→0 も1ビット変化でつながる。

順位が離れれば保証はなく、0 と 2 は 0 と 3 に写り2ビット変わる。符号語の数値を直接増やしても次の位置にはならない。

[Gray の特許 図2・2Aと図3](https://patents.google.com/patent/US2632058A/en) は装置の開示。[SymPy 1.14.0 の `bin_to_gray` と `gray_to_bin`](https://github.com/sympy/sympy/blob/sympy-1.14.0/sympy/combinatorics/graycode.py#L336-L381) は文字列で往復する。

<a id="fixed-weight"></a>

### 08 と 11　6 灯のうち 3 灯を点ける

6 ビットを左から上位順に並べ、1 を点灯、0 を消灯とする。3 灯が点く配置は 6 個から 3 個を選ぶ 20 通り。**どの配置を次に選ぶか**で、切り替える灯の数が変わる。

![数値順と最小切替順で 20 配置を比較。＋ は点ける灯、− は消す灯。数値順では最大 6 灯が変わり、反射順では先頭へ戻すときも 2 灯](../design/images/lamps.png)

- **数値順**で `001110` の次は `010011`。間の `001111`・`010000`・`010001`・`010010` は点灯数が順に 4、1、2、2 なので飛ばす。[08 の next](masks.md#case-08) は 8 ビット用なので、デモでは返り値が 64 以上になったら止める。最後は `111000` で、先頭には戻さない。
- **最小切替順**では、順位 0〜63 を `gray` で反射二進 Gray 符号に変え、1 が 3 個の語だけ残す。`000111 → 001101 → 001110 → 001011 → … → 100011` と進み、最後に `000111` に戻せる。

| 順序 | 2 灯切替 | 4 灯切替 | 6 灯切替 | 計 |
|---|---:|---:|---:|---:|
| 数値順 | 14 | 4 | 1（`011100 → 100011`） | 19 |
| 最小切替順（復帰を含む） | 20 | 0 | 0 | 20 |

異なる配置で点灯数を保つには、最低でも 1 灯を消して別の 1 灯を点ける。2 灯という最小値は前後の配置の差を表す。灯の物理的な隣接や、切替中も常に 3 灯が点くことは保証しない。点灯数が 0 または 6 なら配置は一つで、移動はない。

リポジトリ直下で `node examples/demo.mjs` を実行すると、両方の順と切替数を表示する。[JavaScript](../../examples/lamps.mjs)・[Python](../../examples/lamps.py)・[C#](../../csharp/BitRadix.cs) の例は 64 語の全数参照と照合する。[資料とビットの向き](../sources/codes.md#fixed-sum)・[3〜7 進の桁和固定との比較](../radix.md#fixed-sum)

<a id="case-12"></a>

## 12　座標を Morton 順のキーにする `morton` / `split`

4ビットずつの座標 (x,y) を8ビットにまとめる。x を下から偶数位置、y を奇数位置に散らして OR をとる。マスクは 0x55 と 0xAA。(3,2) は 00001101₂ = 13。逆は同じマスクで抽出する。

行優先の `16y+x` に比べ配置の手間は増えるが、上位の桁対を固定すれば正方形の区画ごとにキーが連続する。キー 3→4 は (1,1)→(2,0) で、上下左右に隣接する保証はない。16 以上の座標は拒否する。

[libmorton v0.2.12 の `m2D_e_BMI` と `m2D_d_BMI`](https://github.com/Forceflow/libmorton/blob/v0.2.12/include/libmorton/morton_BMI.h#L9-L38) は二進の実装例。[多値への一般化と書誌上の限界](../sources/codes.md) も参照。

### 長方形を連続区間に分ける `mortonRanges`

x、y がともに 1〜2 の 2×2 マスを選ぶ。左上から右下までの番号は 3〜12 の 10 個。そのうち 4、5、7、8、10、11 は範囲外にある。

```js
import { mortonRanges } from './examples/bits.mjs';

mortonRanges(1n, 1n, 2n, 2n); // [[3n,3n], [6n,6n], [9n,9n], [12n,12n]]
mortonRanges(0n, 0n, 1n, 1n); // [[0n,3n]]
```

引数は `(x0, y0, x1, y1)`。各軸は 0〜15、両端を含み、下限が上限を超える入力は拒否する。戻り値はキーが連続する限りまとめた `[先頭, 末尾]` の配列。C# の `BitRadix.MortonRanges` も同じ順で返す。正方形の区画が丸ごと入る場合は、下位ビットを調べずに区間を確定できる。分割方法と [2〜7 進の比較](../radix.md#morton-range) を参照。

[Tropf・Herzog の図9](../sources/tropf-herzog.md) では最下位ビットが y のため、図の x と y を交換して `mortonRanges(5n, 3n, 10n, 5n)` を呼ぶ。18 点を区間にすると次の 8 本になる。

```text
[27,27] [30,31] [49,49] [51,55]   [74,75] [78,78] [96,100] [102,102]
```

58 を調べた時点で、図9では 55 と 74 を境に探索木の両側を絞る。上の出力でも 56〜73 はどの区間にも入らない。ここでの実装は木を使わず、長方形から該当区間を直接求める。

<a id="case-13"></a>

## 13　ビットの向きを入れ替える `reverse`

1バイトを逆順のビット配置に変換する。各段で `((x & m) << d) OR ((x >> d) & m)` とし、(d,m) を (1,0x55)、(2,0x33)、(4,0x0F) とする。0x16（00010110₂）は 0x68 になる。

8回の逐次取り出しを3段の交換にまとめる。先頭の0を詰めてから反転すると結果が変わる。複数バイトの語ではバイト内反転とバイト順反転を分ける。[Anderson, Reverse an N-bit quantity in parallel](https://graphics.stanford.edu/~seander/bithacks.html#ReverseParallel) と [RISC-V の `brev8`・`rev8`](https://docs.riscv.org/reference/isa/v20260120/unpriv/b-st-ext.html) を参照。`brev8` は各バイトの中だけを反転し、語全体のバイト順は変えない（バイト順は `rev8`）。

<a id="case-14"></a>

## 14　まばらなフラグをまとめる `gather` / `scatter`

8ビットのマスク m の1を下から順に取り出し、対応する x のビットを下位へ詰める。逆方向は詰めたビットを同順に配る。m=0x36 は位置 1,2,4,5 を選び、0xAA の抽出結果は9、再配置すると 0x22。

`scatter(gather(x,m),m)=x & m`。マスク外の情報は失う。マスク0ではどちらも0。ループは全位置を走査する代わりに選択数だけ反復する。[Clang の BMI2 ヘッダー `_pext_u32`・`_pdep_u32`](https://github.com/llvm/llvm-project/blob/main/clang/lib/Headers/bmi2intrin.h) は x86 の PEXT・PDEP に対応し、[libmorton](https://github.com/Forceflow/libmorton/blob/v0.2.12/include/libmorton/morton_BMI.h#L9-L38) が座標に利用する。

<a id="case-15"></a>

## 15　立っているビットの順位と位置を引く `rank` / `select`

最下位を位置0とする。8ビットの x に対して `rank(x,i)=pop(x & ((1<<i)−1))` は区間 [0,i) の1の個数。select は最下位の1を k 回消した後の CTZ。0xB4 の位置列は 2,4,5,7 なので rank(5)=2、select(2)=5。

i は 0〜8。幅と同じだけ左シフトできない環境では i=8 を別処理する。k は0始まりで、該当なしは −1。短い語では索引が不要だが、大きな k では反復が増える。

[Vigna §§3,5](https://vigna.di.unimi.it/ftp/papers/Broadword.pdf) はブロックの小計や語内並列選択を扱う。実装例は SDSL-lite の [`rank_support_v::rank`](https://github.com/simongog/sdsl-lite/blob/master/include/sdsl/rank_support_v.hpp) と [`select_support_mcl::select`](https://github.com/simongog/sdsl-lite/blob/master/include/sdsl/select_support_mcl.hpp)。後者の引数は1始まり。

<a id="case-16"></a>

## 16　盤面の駒をまとめて東へ移す `east`

8×8 の各マスに1ビットを割り当て、A1 を bit 0、H1 を bit 7、A2 を bit 8 とする。64ビットの集合 B に対して `(B & 0x7F7F7F7F7F7F7F7F) << 1`。0x81 の A1 と H1 は、東隣の盤内集合としては B1（0x02）だけになる。

マスごとの座標検査を1回のマスクとシフトにまとめる。H 列を残せば H1 が A2 に回り込む。移動先の占有やルールは判定しない。[Stockfish `FileHBB` と `shift` の EAST 分岐](https://github.com/official-stockfish/Stockfish/blob/master/src/bitboard.h) で使われている。
