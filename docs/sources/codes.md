# 反射 Gray 符号・Morton 順序・桁上げ先読みの原典

全資料の確認日 2026-12-14（JST）。基数を `b`、桁数を `w ≥ 1` とし、各桁は `0…b−1` の非冗長な整数とする。桁列は左が最上位で、先頭のゼロも幅に含める。添字のない閾値や距離は十進で示す。

## 3〜7進で何が裏付けられるか

各行の **G** は反射 Gray 符号の原論文と汎用ソフトウェア、**M** は非負整数の桁交互配置の論文、**A** は任意基数の先読み加算の特許資料を指す。資料の該当箇所は下記に記す。表の数値は各一般式から求めた検証用の期待値であり、個別の装置の測定値ではない。

| 基数 | Gray 符号と Morton 型の配置（G・M） | 桁上げの生成と伝播（A、局所和 `s`） | 基数固有の裏付けと限界 |
|---:|---|---|---|
| 3 | 反射列の末尾は `22₃`。格子内の番号は `x + 3y` | `s ≥ 3` で生成、`s = 2` で伝播 | G の表1・SageMath の生成例。Jones §5.2 の真理値表と Bocharov ほか §3.2 の回路提案 |
| 4 | 末尾は `30₄`。番号は `x + 4y` | `s ≥ 4` で生成、`s = 3` で伝播 | G の表2。Lablans の4進真理値表、Borgström ほか §4.1 の回路案と機能シミュレーション |
| 5 | 末尾は `44₅`。番号は `x + 5y` | `s ≥ 5` で生成、`s = 4` で伝播 | G・M・A の適用。5値信号で動く先読み加算器の実機は未確認 |
| 6 | 末尾は `50₆`。番号は `x + 6y` | `s ≥ 6` で生成、`s = 5` で伝播 | G・M・A の適用。6値信号で動く先読み加算器の実機は未確認 |
| 7 | 末尾は `66₇`。番号は `x + 7y` | `s ≥ 7` で生成、`s = 6` で伝播 | G・M・A の適用。7値信号で動く先読み加算器の実機は未確認 |

Gray の末尾は `w = 2` の例。格子番号は1階層の `b × b` 分割で `x,y ∈ [0,b−1]` とする。G・M の数学上の桁数と記憶媒体の物理状態数は独立である。以下の整数例は通常の二値計算機で再現できる。特許、機能モデル、設計図については製造・実測の証拠を別に扱う。

## G　反射 Gray 符号

**往復の原典**　Bouyuklieva ほか、[Generating m-Ary Gray Codes and Related Algorithms](https://www.mdpi.com/1999-4893/17/7/311)（2024）§2、定義1、定理2の式 (2)、系1の式 (3)、Algorithm 7 の `Gray_refl_rank` と `Gray_refl_unrank`。表1は3進3桁、表2は4進2桁。§3 の剰余を使う別の Gray 符号は対象外とする。

- **順位から符号語へ**　0始まりの順位の各桁を `a` とする。左から順に、確定した上位 **Gray 桁** の総和が偶数なら `g = a`、奇数なら `g = b−1−a` とする。
- **符号語から順位へ**　同じ上位 Gray 桁の偶奇で `a = g` または `a = b−1−g` を選ぶ。全語の事前列挙なしに指定順位を変換できる。4進3桁の順位 `100₄` は符号語 `130₄` に対応する。入力の上位桁の和を代用すると末尾を誤って `133₄` にする。
- **隣り合う語と両端**　定義1では、先頭桁が偶数の区間は下位列を順に、奇数の区間は逆順にたどる。区間の継ぎ目で下位列が一致するため、通常の隣接語は1桁だけが ±1 変わる。例えば3進の `02₃ → 10₃` という順位の増加は `02₃ → 12₃` となる。
- **本調査での端点の導出**　先頭は全桁ゼロ。偶数基数なら最終区間が逆順なので末尾は `(b−1) 0 … 0`、奇数基数なら順方向が再帰して全桁が `b−1`。末尾から先頭で変わる桁数は前者が1、後者が `w`。したがって1桁幅は両者とも1桁だけ変わる。変わる各桁の通常の絶対差は `b−1` なので、3〜7進では1桁だけ変わる場合も差は1を超える。剰余環上の距離とは区別する。

**確認した実装**　[SageMath 10.6 の `sage.combinat.gray_codes.product`](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/gray_codes.py#L9-L103) は混合基数の反射列を、次に変更する位置と ±1 の組で返す。[公式例](https://doc.sagemath.org/html/en/reference/combinat/sage/combinat/gray_codes.html#sage.combinat.gray_codes.product) は `product([3,3,3])`。各位置に同じ `b` を指定すれば3〜7進を共通に扱える。初期の全ゼロ語は呼び出し側で用意し、配列の位置0を最下位と読む。これは次の語への更新用で、順位指定の逆変換は G の式 (2) を参照する。

**二値との対照**　Frank Gray、[米国特許 US2632058A](https://patents.google.com/patent/US2632058A/en) の図2・2Aに続く反射生成例と図3の受信器の説明で、2桁の順序 `00, 01, 11, 10` と受信側の復号を確認した。特許は装置の開示である。[SymPy 1.14.0 の `bin_to_gray` と `gray_to_bin`](https://github.com/sympy/sympy/blob/sympy-1.14.0/sympy/combinatorics/graycode.py#L336-L381) は最上位を保存し、隣接ビットの XOR と累積 XOR を文字列で計算する。符号なし固定幅でまとめて符号化すれば `g = n XOR (n >> 1)`（ゼロ埋め論理右シフト）。この式をそのまま非二値の桁列には用いない。

<a id="fixed-sum"></a>

### 重みや桁和を固定する（2026-12-19 確認）

- [MIT HAKMEM, item 175（Gosper）](https://www.plover.com/~mjd/misc/hbaker-archive/hakmem/hacks.html) は 1 の数が等しい、次に大きい整数を求める。[08](../cases/masks.md#case-08) の幅や末尾の扱いはこの教材の取り決め。
- [Ruskey, Combinatorial Generation §5.3, p.127](https://page.math.tu-berlin.de/~felsner/SemWS17-18/Ruskey-Comb-Gen.pdf#page=149) の式 (5.4) と補題 5.2 は、反射二進 Gray 順を重みで絞ったときの 2 ビット交換を扱う。同書は右に桁を付ける。本例は上位桁を左に置くため、書籍の語を左右反転して読む。6 灯中 3 灯の端点と復帰は[教材の全数照合](../../tests/bits.test.mjs)でも確認した。
- [Vajnovszki・Vernay, Restricted compositions and permutations, 命題 1(ii)・定理 1](https://v.vincent.u-bourgogne.fr/0ABS/0ART/bound_comp_rev2.pdf#page=5) は、桁ごとに上限を持つ列の反射順を合計の範囲で制限する。下限と上限を同じ合計にすると、1 桁だけ変わる場合は除かれ、2 桁が +1 と −1 になる。[3〜7 進の例](../radix.md#fixed-sum)では各桁の上限と合計をともに b−1 とした。末尾と先頭を結ぶ辺は連続対に含めない。

## M　Morton 型の桁交互配置

**桁配置の原典**　Josef Dick、[原論文 v4 §2.3、PDF 10頁、命題4の直後](https://arxiv.org/pdf/1007.0842v4#page=10) と [訂正稿 v5 §3、6頁、式 (6) 直前](https://arxiv.org/pdf/1007.0842v5#page=6) に非負整数の桁を交互に入れる写像 `E_d` がある。訂正稿の式は紙面でも確認した。これは準モンテカルロ法での Walsh 周波数の添字の写像である。以下では `d = 2`、出力1個とし、有限桁を座標に読み替える。桁の配置だけなら合成数の4や6でも成立する。有限体を用いる点集合の構成や積分誤差の評価には立ち入らない。

**本調査の一般化**　各座標を `w` 桁の非負整数、最下位から数えた桁を `xᵢ, yᵢ` とし、`x` を偶数位置に置く。座標から `2w` 桁のキーを求め、昇順で格子をたどる。

```text
z = Σ (xᵢ + b·yᵢ) · b^(2i)       （0 ≤ i < w）
xᵢ = floor(z / b^(2i)) mod b
yᵢ = floor(z / b^(2i+1)) mod b
```

各階層の子番号は `xᵢ + b·yᵢ`。上位の桁対を固定すると、残り `k` 対の全キーは連続する `b^(2k)` 個の範囲に収まる。この範囲を得るための座標一覧は不要となる。単純な全体の行優先順とは、分割が2階層以上で異なる。例えば3進2桁で `x=12₃, y=01₃` なら `z=0112₃`。キー `0022₃ → 0100₃` は座標 `(02₃,02₃) → (10₃,00₃)` に移り、マンハッタン距離は3。連番でも格子上の隣接や Gray 符号の1桁変化は保証されない。

**確認した二値実装**　[libmorton v0.2.12 の `morton2D_64_encode` と `morton2D_64_decode`](https://github.com/Forceflow/libmorton/blob/v0.2.12/include/libmorton/morton.h#L23-L98) はコンパイル条件で処理を選ぶ。[同版の `m2D_e_BMI` と `m2D_d_BMI`](https://github.com/Forceflow/libmorton/blob/v0.2.12/include/libmorton/morton_BMI.h#L9-L38) は `0x5555555555555555` と `0xAAAAAAAAAAAAAAAA` をマスクとして、BMI2 の PDEP で分配し PEXT で抽出する。各32ビットの座標を64ビットに収める例で、マスクに入り切らない上位ビットは戻らない。通常の64ビット版のフォールバックは表引き。実機での命令選択や処理速度は未測定。

**範囲検索**　[二進の探索木で範囲外のキーを除く例](tropf-herzog.md) と、[区画を分割して 2〜7 進で同じ配置を比べた例](../radix.md#morton-range) を参照。

## A　桁上げを先読みする加算器

**一般基数の原典**　Arnold Weinberger、[米国特許 US3983382A](https://patents.google.com/patent/US3983382A/en)。[原本の第7〜8欄、式 (12) の直後](https://patentimages.storage.googleapis.com/3d/44/07/bb0f6c5a8d8abb/US3983382.pdf#page=14) と [第9欄冒頭](https://patentimages.storage.googleapis.com/3d/44/07/bb0f6c5a8d8abb/US3983382.pdf#page=15) で、基数 `r ≥ 2` の出力キャリーを展開した式を目視した。式 (12) 自体は全桁ゼロの検出用である。[図9](https://patentimages.storage.googleapis.com/3d/44/07/bb0f6c5a8d8abb/US3983382.pdf#page=6) は先行技術の図であり、先読みへの入力が `s ≥ r` と `s ≥ r−1` であることも目視した。

**本調査で用いる式**　下位から桁を数える。2オペランドの同じ桁の和を `s = aᵢ + bᵢ`、入力キャリーを `c ∈ {0,1}` とする。局所和にキャリーを含める前に、次の3通りを判定できる。

| 局所和 | 出力キャリー | 動作 |
|---|---:|---|
| `s ≤ b−2` | 0 | キャリーを止める |
| `s = b−1` | `c` | 下位からのキャリーを伝える |
| `s ≥ b` | 1 | キャリーを生成する |

`G = [s ≥ b]`、`P = [s = b−1]` とすると、出力は `G ∨ (P ∧ c)`、和の桁は `(s+c) mod b`。特許本文の出力キャリーの展開式と対応する。図9の `P′ = [s ≥ b−1]` を使っても、`P` と `P′` の差が出るのは `G = 1` の場合だけなので、キャリー出力は一致する。伝播信号の値自体を比較する際は定義を固定する。

**並列化の根拠**　Brent と Kung、[A Regular Layout for Parallel Adders、著者再組版 §3 式 (1)、§4 補題1・2](https://maths-people.anu.edu.au/brent/pd/rpb060.pdf#page=2) は2進で `G = a AND b`、`P = a XOR b`、初期キャリー0を用いる。[著者の正誤表](https://maths-people.anu.edu.au/brent/pub/pub060.html) に初出の図5の訂正がある。多値桁でも上の2値キャリー関数を使えば、上位区間 H と下位区間 L の合成は同じになる。

```text
G_HL = G_H ∨ (P_H ∧ G_L)
P_HL = P_H ∧ P_L
c_out = G_HL ∨ (P_HL ∧ c_in)
```

関数合成なので結合順を変えられるが、上下の交換はできない。下位が生成し上位が止めると出力0、逆なら1。リップルは `w` 回の逐次依存を持つ。プレフィックス方式はすべての下位区間の要約を木で計算し、一定入力数の合成器で論理段数を `O(log w)` にできる。これは演算の依存段数で、配線やゲートの遅延を含む実測時間とは別である。最上位の桁上げを含めれば最大 `w+1` 桁。3オペランドなら `2+2+2=20₃` で出力キャリーが2になるため、この2値キャリーの式を直接使えない。

### 実装、設計、実機の区別

| 対象 | 資料と該当箇所 | 何を確認したか | 信号と実証の範囲 |
|---|---|---|---|
| 2進 | [Yosys v0.50、`techlibs/common/techmap.v`](https://github.com/YosysHQ/yosys/blob/v0.50/techlibs/common/techmap.v#L209-L290) | `_90_alu` の `$lcu` と `_90_lcu_brent_kung` の2段階の木。初段に入力キャリーを反映する | 二値の論理合成用実装。特定のターゲットでこの回路が選ばれるかは未確認 |
| 2進 | [Brent と Ewin、Design of an NMOS Parallel Adder](https://maths-people.anu.edu.au/brent/pub/pub071.html) の Abstract と Comments | Brent–Kung の変形を試作し、成功したと著者が報告 | 二値 nMOS。リンク先の短縮版に試験付録 E は含まれず、個別の試験値は未確認 |
| 3進 | [Jones、Ternary Arithmetic §5.2 Add の Unsigned Addition](https://homepage.divms.uiowa.edu/~dwjones/ternary/arith.shtml) | 非負の3進桁と2値キャリーの表。生成時の伝播は不問。続いて停止・伝播・生成を1個の3値信号にまとめる案 | 論理設計と真理値表。平衡3進は別扱い |
| 3進 | [Bocharov ほか、Improved Quantum Ternary Arithmetics §§3.1–3.2、図7・8・11](https://arxiv.org/pdf/1512.03824#page=7) | リップルと先読みの比較、キャリーの3状態と区間の合成 | 3準位の量子回路案。古典的な多値電圧回路や製品の実測を示さない |
| 4進、一般基数 | [Lablans、米国特許 US8209370B2、Carry Look-Ahead Addition](https://patents.google.com/patent/US8209370B2/en) | 4進乗算器の最終加算の `c4`・`r4`・`p4` 表。末尾で任意の基数に Brent–Kung を適用する案に言及 | 4値の桁から2値の先読み部に接続する設計案。5〜7進の同回路の実測を示さない |
| 4進 | [Borgström ほか、Techniques for Modulating Error Resilience in Emerging Multi-Value Technologies §4.1、図5〜7](https://www.sjalander.com/research/pdf/sjalander-cf2016.pdf#page=3) と [PDF 6頁、図9の説明](https://www.sjalander.com/research/pdf/sjalander-cf2016.pdf#page=6) | 2進・4進を扱う Kogge–Stone 型。4進では局所和3で伝播。著者が機能モデルに誤りを注入して評価 | 二値・四値ゲートを組み合わせるシミュレーション。製造した回路の測定ではない |

## 未確認点と探索語

- **Gray**　[Er の1984年論文](https://doi.org/10.1109/TC.1984.5009360) は本文未確認。探索語は `"On Generating the N-ary Reflected Gray Codes" Er filetype:pdf`、`"quinary gray code" "senary" "septenary" reflected`。G と SageMath の根拠は一般の符号・実装までで、5・6・7値の個別機器の採用は未確認。
- **Morton**　[Morton の1966年報告書](https://books.google.com/books/about/A_Computer_Oriented_Geodetic_Data_Base_a.html?id=9FFdHAAACAAJ) は書誌のみ確認。探索語は `"Morton order" "base 3" "digits" interleaving`、`"base 4" "base 5" "base 6" "base 7" "Morton order"`、`"digit interleaving" "base b" space filling curve`。3〜7進の各格子をこの規約で処理する既成の空間索引は未確認。次の調査では座標の基数と分割数を明示する実装を優先する。
- **先読み加算**　5・6・7進の各物理信号による非冗長2オペランド加算器の実測は未確認。探索語は `"quinary" "carry look-ahead" radix-5`、`"senary" "carry look-ahead" radix-6`、`"septenary" "carry look-ahead" radix-7`。二値加算器が一度にまとめる桁数を radix と呼ぶ例は、基数固有の根拠から除いた。
