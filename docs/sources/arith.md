# 整数の乗除算を支える原典と適用範囲

確認日 2026-12-14（JST）。以下の数値は基数の添字がある場合を除き十進で表す。対象は非負の整数と正の除数。原論文の記号は本稿に合わせた。資料を読んだ範囲と独立した計算例を区別し、実機の性能は評価していない。

![この調査の文書の読み方。README と docs/index.md から cases/ の 4 文書、sources/ の 3 文書へたどる流れと、radix.md・Issue の原稿、根拠の種類、確かめていないこと](../design/images/docs.png)

## 商を読む条件と余りまで求める条件

基数 `b ≥ 2`、入力 `0 ≤ n ≤ N`、除数 `y ≥ 2`、切り捨て桁数 `k ≥ 0` とする。`B = b^k`、`x = ceil(B/y)`、`e = xy − B` と置く。正確な積 `P = nx` を作り、`Q = floor(P/B)` と `L = P mod B` に分ける。商だけが必要なら下位 k 桁の出力を省ける。下位の部分積から上位への桁上がりは計算に含める。

[Lemire・Bartlett・Kaser, *Integer Division by Constants: Optimal Bounds*（2021、著者稿 v3）](https://arxiv.org/pdf/2012.12369v3#page=6) の定理は、分母を一般の整数として扱う。論文の `c,m,d` に `x,B,y` を代入すると、`N ≥ y ≥ 2` で次の二つの必要十分条件を得る。[刊行版の表1・定理1〜2](https://pmc.ncbi.nlm.nih.gov/articles/PMC8258644/) も参照。

| 全入力で要求する等式 | 必要十分条件 | 著者稿の箇所 |
|---|---|---|
| `Q = floor(n/y)` | `T e < B`、ただし `T = N − ((N+1) mod y)` | §4.1、p.6、定理1、式(7) |
| 上式と `floor(Ly/B) = n mod y` の両方 | `N e < B` | [§4.2、p.7、定理2、式(11)](https://arxiv.org/pdf/2012.12369v3#page=7) |

`T` は範囲内で最後に現れる「商が変わる直前」の数。商については `T ≤ N` なので、簡易判定 `N e < B` でも十分である。実際、`n = qy + r` と書くと `nx/B = q + (r + ne/B)/y`。この判定の下で `0 ≤ r + ne/B < y` だから商は q となり、さらに `Ly/B = r + ne/B` の整数部から余り r も得られる。下位積を使わず `n − Qy` で余りを計算するなら商の条件だけで足りる。`y = 1` は恒等写像、`N < y` は商が全域で 0 となるため、上表の対象から外した。

**二つの条件を分ける反例。** `N = 15, y = 10, B = 64, x = 7` とすると `e = 6, T = 9`。`Te = 54 < 64` なので商は正しいが、`Ne = 90`。例えば `n = 11` では積 77、商 1、下位 6 ビットの値 13。直接計算は `floor(13×10/64) = 2` となり、真の余り 1 と一致しない。これは本調査で構成した例である。

### 2〜7進に当てはめた計算

全行で非負の通常の位取り表記を使い、入力幅を w 桁、積幅を W 桁とする。積を先頭ゼロで W 桁にそろえ、上位 W−k 桁を読む。条件判定は上の定理の応用で、下表の定数組や回路が原論文に載っているという意味はない。

| b | w | N | y | x | k | W | B | e | Ne | 最初に商を誤る n | 読み取り値 / 真の商 |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 4 | 15 | 5 | 13 | 6 | 8 | 64 | 1 | 15 | 64 | 13 / 12 |
| 3 | 3 | 26 | 2 | 14 | 3 | 6 | 27 | 1 | 26 | 27 | 14 / 13 |
| 4 | 2 | 15 | 5 | 13 | 3 | 4 | 64 | 1 | 15 | 64 | 13 / 12 |
| 5 | 2 | 24 | 3 | 42 | 3 | 5 | 125 | 1 | 24 | 125 | 42 / 41 |
| 6 | 2 | 35 | 5 | 44 | 3 | 5 | 216 | 4 | 140 | 54 | 11 / 10 |
| 7 | 2 | 48 | 5 | 10 | 2 | 4 | 49 | 1 | 48 | 49 | 10 / 9 |

範囲外の反例では入力と積を十分に拡幅し、x と k だけを固定した。各行で `B/e` は整数で `(B/e) mod y = y−1`。それより小さい n では `ne < B`、その n でちょうど `ne = B` となり、商が 1 大きくなる。元の幅でのオーバーフロー試験とは区別する。6進の例では `N+1 = 36` はまだ正しい。

## 二進の原論文と実装

### 上位語を使う除算と加算補正

[Granlund・Montgomery, *Division by Invariant Integers using Multiplication*（1994）](https://gmplib.org/~tege/divcnst-pldi94.pdf#page=3) の PDF pp.3–4、§4、定理4.2、式(4.3) と [図4.1・4.2](https://gmplib.org/~tege/divcnst-pldi94.pdf#page=4) が根拠。符号なし w ビットの全域に対し、`B = 2^(w+s)` で `0 ≤ xy−B ≤ 2^s` なら商を置き換えられる。論文の 32 ビット `÷10`、`÷7`、`÷14` は順に、上位語と後シフト、加算補正、偶数因子の先シフトを比較できる。

- **補正なし。** 4 ビットの `÷5` では `n = 5` で `5×13 = 65`。8 ビット積の上位 2 ビットは `01₂`。4 ビットで積を打ち切ると 1 しか残らず、商の情報を失う。
- **補正あり。** 本調査の 8 ビット `÷7` では `B = 2048, x = 293 = 256 + 37`。乗数の 9 ビット目を別に扱い、`h = floor(37n/256)`、`Q = (h + ((n−h) >> 1)) >> 2` とする。右シフトは論理シフト。`n = 255` で `h = 36, Q = 36`。`(n+h) >> 3` を 8 ビット加算で実行すると和 291 が 35 に折り返し、商が 4 になる。差を先に半分にすると `0 ≤ h ≤ n` なので途中の和も n 以下に収まる。補正を含む方式は上位桁だけを読む方式と別に扱う。

[LLVM 20.1.8 の `UnsignedDivisionByConstantInfo::get`](https://github.com/llvm/llvm-project/blob/llvmorg-20.1.8/llvm/lib/Support/DivisionByConstantInfo.cpp#L73-L155) は `Magic`、`PreShift`、`PostShift`、`IsAdd` を決める。[同版の `TargetLowering::BuildUDIV`](https://github.com/llvm/llvm-project/blob/llvmorg-20.1.8/llvm/lib/CodeGen/SelectionDAG/TargetLowering.cpp#L6499-L6686) には上位積の選択と、スカラーでの差・半分・加算・後シフトがある。[LLVM の閲覧用ソース](https://llvm.org/docs/doxygen/DivisionByConstantInfo_8cpp_source.html) は版によって処理が変わる。ここで確認したのはコンパイラの実装経路で、特定の対象命令列や導入時期は調べていない。

### 商を作らずに余りを得る

[Lemire・Kaser・Kurz, *Faster Remainder by Direct Computation*（2019、著者稿 v3）](https://arxiv.org/pdf/1902.01961v3#page=6) §3、pp.6–7、定理1・アルゴリズム2は二進の下位積を用いる。例えば上表の 4 ビット `÷5` で `n = 14` なら `P = 182, L = 54` なので `floor(54×5/64) = 4`。2 回目の積 270 は 8 ビットを超える。下位 8 ビットに縮めると 14 となり、余りを 0 と誤る。

[著者らの fastmod の `computeM_u32`、`fastmod_u32`](https://github.com/lemire/fastmod/blob/1f3f5dc81e561a9b02a19a59cd577aa413799c96/include/fastmod.h#L201-L220) は 32 ビット符号なし入力、`2 ≤ y < 2^32` で `B = 2^64` とする実装例。最初の積は下位 64 ビットだけを残し、[非 MSVC 用 `mul128_u32`](https://github.com/lemire/fastmod/blob/1f3f5dc81e561a9b02a19a59cd577aa413799c96/include/fastmod.h#L165-L167) は次の積を 128 ビットで作って 64 ビット右シフトする。定数の準備に除算があり、同じ除数を繰り返し使うときは準備を共有できる。商も必要なら既に得た商から余りを引き算で求める案もある。

### 定数乗算と丸め

[GCC の `gcc/expmed.cc`（コミット dbb0de19）](https://gnu.googlesource.com/gcc/%2B/dbb0de198bbd3c9b194218ae56292b7095201124/gcc/expmed.cc) の `synth_mult`、`choose_mult_variant`、`expand_mult_const` は、シフト・加減算列の探索、費用による選択、展開を行う。独立例として `13n = (n << 3) + (n << 2) + n`。4 ビット入力を先に 8 ビットへ拡張すれば `n = 15` で `120 + 60 + 15 = 195`。4 ビットのままでは下位の 3 しか残らない。乗算 1 回とシフト 2 回・加算 2 回の費用は命令セットと実装に依存する。

[RISC-V 非特権 ISA 第 I 巻（確認版 20250508）](https://docs.riscv.org/reference/isa/_attachments/riscv-unprivileged.pdf) の該当命令は次のとおり。命令仕様の確認に限り、搭載製品や性能の実測は含まない。

| 箇所 | 仕様と具体例 | 境界 |
|---|---|---|
| §12.1、§12.3、M / Zmmul | `MULHU` は符号なし XLEN ビット同士の積の上位 XLEN ビットを返す。Zmmul は乗算命令の部分集合を規定する。 | `MUL` だけで得られるのは下位 XLEN ビット。符号付き上位積の `MULH` とも異なる。 |
| [Zba の `sh2add`](https://docs.riscv.org/reference/isa/unpriv/b-st-ext.html)、PDF §29.5.41 | 2 ビット左シフトして第2オペランドを加算。両入力を同じ n にすれば 5 倍になり、`n = 3` では 15。 | 結果は XLEN ビット。全幅の積が必要なら桁あふれを別に扱う。 |
| [V の `vxrm` と `vnclipu`](https://docs.riscv.org/reference/isa/unpriv/v-st-ext.html)、PDF §30.3.8 表47・§30.12.5 | 符号なし整数の右シフト、丸め、狭い幅への飽和をこの順で実施。`rnu` は最近接で中点を上へ丸める。16 ビットから 8 ビットへ 1 ビット右シフトする例で、509 は 254.5 から 255 へ丸める。 | 同じ条件で 511 は 255.5 から 256 へ丸めて 255 へ飽和。下位 8 ビットだけなら 0 になる。`rne` は中点を偶数へ丸めるので 509 では 254。 |

本調査で各基数に適用する場合、1 桁左シフトは b 倍なので `(b+1)n = bn + n`。例えば `n = b−1` なら積は 2 桁の `(b−1)(b−1)` になり、1 桁に縮めると上位桁を失う。二進 CPU 上の定数ビットシフト 1 回で b 倍を置き換えられるのは b が 2 の累乗の場合。桁落としの丸めには `P = QB + L` を使い、`2L ≥ B` のとき 1 を加えると中点を上に取る最近接丸めになる。`B` が奇数なら中点はない。t 桁への飽和は丸めた後に `b^t−1` を上限とする。`2L`、丸めの加算は十分に広い整数で行う。これは本稿の算術上の一般化で、RISC-V に多値の桁シフト命令があるという主張は含まない。

## 3〜7進の乗算例と探索上の限界

下表は各基数の乗算を扱った原典である。いずれも上表の定数を使って商を読む方式の実機採用を確認するものではない。固定除算の数学的根拠は全行共通で、上記の一般分母の定理による。

| 基数 | 一次資料と該当箇所 | 確認した内容と限界 | 媒体・証拠 |
|---:|---|---|---|
| 3 | [Zhao ほか, *Efficient Ternary Logic Circuits Optimized by Ternary Arithmetic Algorithms*（2024）](https://hajim.rochester.edu/ece/sites/friedman/papers/TEmerging_24.pdf#page=9) §V-A、V-C、pp.834–835、表IV | 桁 0,1,2 の 6 桁×6 桁 Wallace 木。1 桁積の桁上がりも部分積に含める。§V-B の平衡表現は別構成。 | 三値回路の提案とシミュレーション。著者は乱数入力で検証。本文・表題を文字層で確認。 |
| 4 | [Etiemble, *CNTFET quaternary multipliers are less efficient than the corresponding binary ones*（2022）](https://arxiv.org/pdf/2206.03252#page=2) §III-A、p.2、図1・表II、§V-B、p.6 の伝搬遅延評価 | 1 桁の乗算結果と桁上がりを多重器で選択する図を確認。表IIの左半分は `A=1, B=0` の行が `QS=1` になっており、整数積 0 と矛盾する。図1と表を目視し、表を正解の基準から外した。 | 四値 CNTFET 回路の提案。4 桁の Wallace 木の遅延評価は最悪経路のシミュレーション。 |
| 5 | [Lablans, 米国特許公開 US20060031278A1](https://patents.google.com/patent/US20060031278A1/en#p-0090) 記載 [0089]、[0097]–[0098]、[0404] | 1 桁定数倍の下位の剰余と桁上がりを別々の表で表す。`4×4 = 31₅`。2 倍の剰余写像について [0089] の「非可逆」とする記述は、出力 0,2,4,1,3 が相異なることと矛盾する。 | 多値論理回路の特許提案。公開公報のテキストを確認。製品や実測の証拠は未確認。 |
| 6 | [swixknife の `Sezimal.__multiplication` と `__mul__`](https://github.com/aricaldeira/swixknife/blob/9542c04b266726468bdd230d740aaf15590a90de/swixknife/sezimal.py#L639-L725)、[`__basic_division`](https://github.com/aricaldeira/swixknife/blob/9542c04b266726468bdd230d740aaf15590a90de/swixknife/sezimal.py#L736-L749)、[`__divmod__`](https://github.com/aricaldeira/swixknife/blob/9542c04b266726468bdd230d740aaf15590a90de/swixknife/sezimal.py#L935-L960) | 乗算は桁別の表引き、桁上がり、桁位置に合わせた部分積加算。整数の商余は 6 進文字列から Python 整数に変換して `divmod` を使う。 | 二進 CPU 向け Python の実装を読んで確認。六値素子や上位桁除算の例には数えない。 |
| 7 | [Ho・Smith, *Integrator-Chain Multiplier*（1990）](https://www.eecg.toronto.edu/~pagiamt/kcsmith/00122648.pdf#page=3) §3.3、p.365、式(1)・図3、§4、p.368 | 7 進 4 桁×4 桁の積分器列。桁集合は `−4…4` の 9 種類で、通常の 0…6 と異なる。式と図を目視確認。 | スイッチトキャパシタの多値回路案。主要ブロックの SPICE 検証を本文で確認。7 水準の非負整数演算器としては扱えない。 |

特定の基数で上位桁だけから固定除算する実装や実測は、以下の検索語では特定できなかった。検索結果の不在は非存在の証明にはならない。追加調査では、係数の表現、商を確定する補正の有無、出力の丸め方が明示された設計を優先する。

| 基数 | 探索語 |
|---:|---|
| 3 | `ternary radix-3 "division by constants" reciprocal ternary multiplier logic` |
| 4 | `"quaternary" "division by constants" radix-4 multiplication constant divider` |
| 5 | `"quinary" "division by constants" radix 5 multiplier circuits` |
| 6 | `"senary" "division by constants" radix 6 divider multiplier` |
| 7 | `"septenary" "division by constants" radix 7 multipliers` |

## SN74284 と SN74285 で上位 2 ビットを読む場合

Texas Instruments の *4-Bit by 4-Bit Parallel Binary Multipliers*（1972 年 5 月、1983 年 12 月改訂、第三者サイト掲載の TI 原票）を使用。以下の端子、図、電気的数値は PDF を画像化して目視確認した。出力段の名称は等価回路図から読み取ったもので、OCR で欠ける負論理記号も図と照合した。

| 原票の箇所 | 確認事項 |
|---|---|
| [p.3-922、PDF p.1、N 形上面図と論理記号](https://www.pulsar-cad.com/datasheets/34/03/00000000334.pdf#page=1) | A が最下位。入力 `1D,1C,1B,1A` は 4,7,6,5 番、`2D,2C,2B,2A` は 15,1,2,3 番。VCC は 16 番、GND は 8 番。`/GA` は 14 番、`/GB` は 13 番。SN74284N の `Y7,Y6,Y5,Y4` は順に 9,10,11,12 番。同じ端子が SN74285N では `Y3,Y2,Y1,Y0`。 |
| [p.3-923、PDF p.2、図 A と出力等価回路](https://www.pulsar-cad.com/datasheets/34/03/00000000334.pdf#page=2) | 両イネーブルは L で有効。同じ 2 語を 2 個へ並列に入れて正論理で 8 ビットの整数積を得る。出力トランジスタのエミッタは接地、コレクタが出力端子で、内部の能動プルアップは描かれていない。 |
| [p.3-925、PDF p.4、推奨動作条件と電気的特性](https://www.pulsar-cad.com/datasheets/34/03/00000000334.pdf#page=4) | SN74 の電源は 4.75〜5.25 V、周囲温度 0〜70 ℃。入力 H は 2 V 以上、L は 0.8 V 以下。推奨 `VOH` 上限 5.5 V、`IOL` 上限 16 mA。最小電源、`VIH=2 V`、`VIL=0.8 V` の試験で `VOL` 最大 0.4 V（12 mA）または 0.45 V（16 mA）。`VOH=5.5 V` で `IOH` は最大 40 µA。 |
| [同頁、スイッチング特性](https://www.pulsar-cad.com/datasheets/34/03/00000000334.pdf#page=4) | VCC 5 V、25 ℃、対 GND の CL 30 pF、対 VCC の RL1 300 Ω、対 GND の RL2 600 Ω。立上り・立下りとも語入力から典型 40 ns、最大 60 ns、イネーブルから典型 20 ns、最大 30 ns。この負荷と温度での値であり、任意の実装の保証時間には使えない。 |

**読み出しの条件。** 図の出力段はオープンコレクタ構成で、H を得るには外部のプルアップなどが必要になる。[TI, *Comparator Output Types*, §2.1、p.2](https://www.ti.com/lit/an/slca006a/slca006a.pdf#page=2) の一般原理も参照。試験時の `IOH` は H を駆動できる電流として扱えない。受け側の入力しきい値、入力電流、配線容量、L 時の総吸い込み電流に合わせてプルアップと読み取り時刻を決める。試験負荷をそのまま推奨抵抗値にはしない。LED 表示は必要に応じバッファと限流を別に設計する。

**資料から導く実験案。** 入力の一方を `1101₂`（13）に固定し、他方へ 0〜15 を与える。`4×13 = 00110100₂` と `5×13 = 01000001₂` の上位 2 ビットはそれぞれ `00₂`、`01₂`。商しか読まない場合は SN74284N の `Y7:Y6`（9:10 番）だけが必要で、SN74285N から上位側への接続は図 A にない。2 個で既に積を得ている回路でも同じ位置を観測できる。TI が示すのは乗算動作であり、ここでの固定除算、表示、遅延余裕、実機の動作はいずれも実測していない。
