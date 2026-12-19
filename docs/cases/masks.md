# 06–10　集合の列挙とワード内の並列処理

[一覧](../index.md) · [再現コード](../../examples/bits.mjs) · [差分テスト](../../tests/bits.test.mjs)

全例の出典確認日　2026-12-14（JST）。コードは本調査の独立例。入力は符号なし整数、右シフトはゼロ埋め、整数除算は切り捨て。対象 ISA による速度差は未測定。

![06〜10 の例をビットのマスで示す。最下位の 1 の取り出し、両端の 0 の数え方、同じ個数の次の組合せ、2・4・8 ビットの区画で足す popcount、2 バイトの区切り文字の検出](../design/images/masks.png)

<a id="case-06"></a>

## 06　最下位の1を取り出し、消す `lowest`

8ビットの集合 x から次の要素を列挙する。下から1個ずつ探す代わりに `x & (−x)` が最小要素のマスク、`x & (x−1)` が残りになる。44（00101100₂）なら 4 と 40。減算で最下位の1より下がすべて反転するためで、負号は2の補数として下位8ビットだけで足りる。

0 なら双方0を返す。位置 0 が存在するとは限らない。疎な集合では消去の反復数は立っている数だけ。密な集合を数えるだけなら 09 も候補。

[Stockfish `least_significant_square_bb` と `pop_lsb`](https://github.com/official-stockfish/Stockfish/blob/master/src/bitboard.h) は64ビット盤面の非ゼロを前提に抽出・消去する。0での値は本例の規約。

<a id="case-07"></a>

## 07　両端の連続する0を数える `zeros`

8ビットの 40（00101000₂）は CLZ=2、CTZ=3。最上位の1の位置やアラインメントを調べる用途に使える。右へ 1,2,4 ビットずらした値との OR を順次とって最上位の1から下を埋めると、`CLZ=8−pop(fill)`。最下位の1の下だけ1にすれば `CTZ=pop(((x & −x)−1) & 255)`。

0 ではどちらも8。マスクなしの −1 を無限幅のまま数えられない。1桁ずつの探索を固定手順にできるが、[RISC-V Zbb の `clz` と `ctz`](https://docs.riscv.org/reference/isa/v20260120/unpriv/b-st-ext.html) なら各1命令。ゼロの結果は XLEN なので、8ビットをゼロ拡張した場合の CLZ やゼロ入力の CTZ は幅を合わせる。実装例は [Stockfish `lsb` と `msb`](https://github.com/official-stockfish/Stockfish/blob/master/src/bitboard.h) のコンパイラ組み込み関数の分岐。

<a id="case-08"></a>

## 08　同じ人数を選ぶ次の組合せ `next`

8人から3人を選ぶ集合を、整数の昇順で列挙する。7（00000111₂）の次は 11（00001011₂）。`c=x & −x`、`r=x+c` で下位の連続した1の列を繰り上げ、残る1を右端へ詰め直す。

```text
next = r OR (((r XOR x) >> 2) / c)
```

c は2の累乗。x=0 は除算前に、r≥256 は切り詰める前に除き、次がないことを `null` で返す。たとえば 11100000₂ に次はない。増分ごとに popcount を調べる必要がなくなるが、変数シフトや除算の費用が残る。

[Anderson, Compute the lexicographically next bit permutation](https://graphics.stanford.edu/~seander/bithacks.html#NextBitPermutation) の除算を使う代案を参照。ここでは繰り上げ前後の XOR から下位の列を再構成した。同じ形の式は Warren『Hacker's Delight』第2版 §2-1 の snoob として知られるが、書籍の本文はこの調査では確認していない。この式を使う製品は未確認。探索語は `snoob next bit permutation implementation`。

[6 灯中 3 灯を点ける例](layout.md#fixed-weight)では、同じ 20 配置を `next` の数値順と、反射 Gray 符号から選んだ順で比較する。

<a id="case-09"></a>

## 09　小計をワード内でまとめる `pop`

8ビットを1ビットずつ調べる代わりに、隣接する2ビット、4ビット、8ビットの順に1の個数を合計する。0xB4 は 10 11 01 00、2ビット単位の小計は 1,2,1,0、半バイト単位では 3,1。結果は 4。

```text
p = x − ((x >> 1) & 0x55)
h = (p & 0x33) + ((p >> 2) & 0x33)
count = (h + (h >> 4)) & 0x0F
```

最初の減算は各ペアで `2a+b−a=a+b`。各小計の最大は 2,4,8 なので次の区画を汚さない。最終マスクを外すと 0xFF は 0x48 になる。

[CPython 3.13.0 `_Py_popcount32`](https://github.com/python/cpython/blob/v3.13.0/Include/internal/pycore_bitutils.h#L89-L130) の組み込み関数を使わない分岐は32ビットの SWAR を採用する。[RISC-V Zbb の `cpop`](https://docs.riscv.org/reference/isa/v20260120/unpriv/b-st-ext.html) は語全体を数える。[Vigna §3 と呼び出し元](../sources/sets.md) も参照。

<a id="case-10"></a>

## 10　2バイトのどちらかに区切りがあるか `hasByte`

16ビットの w から8ビットの c を探す。各バイトを c と XOR して一致をゼロに変える。0x412C なら c=0x2C（コンマ）を検出する。c=0 はゼロバイトの検出。

```text
z = w XOR (c × 0x0101)
found = ((z − 0x0101) & ~z & 0x8080) ≠ 0
```

ゼロがなければ各バイトから1を借りずに引ける。ゼロがあれば最初のゼロは必ず検出できる。減算は下位16ビットで足りる。ただし 0x0100 は下位からの借りで 0x8080 が立つ。**存在判定だけ**に使い、位置ごとに数えるなら各バイトの下位7ビットへの独立加算などで正確なマスクを作る。

単純な2回の比較を並列化するが、メモリの有効範囲を越えて読み込めるわけではない。[glibc 2.39 `find_zero_low` と `find_zero_all`、`find_eq_low` と `find_eq_all`](https://github.com/bminor/glibc/blob/glibc-2.39/sysdeps/generic/string-fza.h#L24-L64) が使い分ける。[RISC-V Zbb `orc.b`](https://docs.riscv.org/reference/isa/v20260120/unpriv/b-st-ext.html) は非ゼロのバイトを各 0xFF に変換するため、反転すれば厳密なゼロ位置が分かる。
