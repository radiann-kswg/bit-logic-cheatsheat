# 3〜7値の多重集合、ワード内比較、記号列の rank / select

全資料の確認日　2026-12-14（日本時間）

![この調査の文書の読み方。README と docs/index.md から cases/ の 4 文書、sources/ の 3 文書へたどる流れと、radix.md・Issue の原稿、根拠の種類、確かめていないこと](../design/images/docs.png)

同じ「5値」でも、個数の上限が4、文字の種類が5、木の分岐数が5という条件は独立している。たとえば6記号を4分木で検索する実装がある。以下では原典の定義・提案と、著者が実装や測定を報告した範囲、本調査のデモで選んだ条件を区別する。PDF は本文の文字層を参照した。掲載実装の再ビルド、ベンチマークの追試、実機の信号測定は行っていない。

## 15枠の対応

多重集合は全行で[上限付きの一般定義][bag]、ワード内比較は[二進フィールドの一般式][word]、記号列は[多記号列に対する問い合わせ][seq]を使う。表の並列演算・索引の具体例には、同じ状態数で別の演算や格納法を採るものも含めた。

| b | 集合・マスクに使う個数 | ワード内並列の関連事例 | データ構造の関連事例 | 符号・媒体 |
|---:|---|---|---|---|
| 3 | [上限2][bag]。1の補も1 | [Jones][bct] は2ビットの3進桁を並列に合成 | [Fischer・Peters][trit] は3記号の LOUDS で rank / select を実装 | 前者は二進32ビット、後者は5桁を1バイトに格納 |
| 4 | [上限3][bag]。1の補は2 | [BWA][bwa] が2ビットずつ32記号を照合 | [BWA][bwa] の出現数集計と [Gottlieb・Reinert][rank] の4記号 rank 実測 | 二進64ビットやビットベクトル。4分木は不要 |
| 5 | [上限4][bag]。1の補は3 | [Gottlieb・Reinert][rank] が3枚のビット面で一致位置を復元 | [同論文][rank] の5記号 rank 実測。select の実測は未確認 | 二進ビット面。索引の補助領域は別途必要 |
| 6 | [上限5][bag]。1の補は4 | [AWFM-index][awfm] は6記号の照合をビット面で実装 | [qwt][qwt] に6記号の rank / select の使用例 | 前者は AVX2、後者は4分木と二進記憶 |
| 7 | [上限6][bag]。1の補は5 | [Boothby・Bradshaw][field] は有限体 F₇ の加算をビット面で実装 | [SeqAn3][fm] で DNA 5文字に区切りと番兵を含めると最大7記号。構成から算出 | 前者は二進ワード、後者は二進ビットベクトルを使う木 |

個数の上限2〜6は、同じ定義のパラメーターを置き換えたもの。表のどの欄にも、3〜7段階の電圧を用いた演算素子や記憶素子の実証は含まれない。

## 1. 多重集合とマスク

**原典の定義**　K. P. Girish・Sunil Jacob John, [On Multiset Topologies][bag]（2012、pp.38–39、§2 Definitions 2.1–2.3、項目 (iii)–(vi)、Remark 2.1）は、各要素の出現数、上限 `w`、補集合、上限付き加算を定義する。要素ごとに個数を `a,c` とすれば、共通部分は `min(a,c)`、差は `max(a−c,0)`、補は `w−a`。和集合の `max(a,c)` と飽和加算の `min(w,a+c)` は異なる。総個数は個数の総和、異なる要素の数は正の個数を持つ要素数である。

**実装例**　[CPython 3.13.0 の Counter][counter] の `__missing__`、`total`、`__and__`、`__sub__`、`__or__` が、欠けた要素の個数0、合計、最小、正の差、最大を扱う。カウンター自体には上限 `b−1` がない。演算子 `-` と、負の個数を残せる `subtract()` も区別する。

**本調査のデモ**　`bag(a,c)` は1要素ずつ `w=b−1` で照合する。差は `a−min(a,c)` と同値。例えば `a=1` と補の共通部分は全行で1になる。通常の集合と同じ排中・矛盾の法則を仮定すると誤る。b種類の要素の任意の部分集合を保持するには `2^b` 通りが必要になる。1-of-b は1つの状態を選び、一般の b ビットのマスクは複数を同時に選べる。

## 2. ワード内比較とビット面

**原典の一般式**　S. Vigna, [Broadword Implementation of Rank/Select Queries][word] の §2、§4（著者版 pp.4–6）は各 k ビット区画の上位ビットをそろえたマスクを使い、並列減算と比較を構成する。上位ビットもデータに使う場合の符号なし比較には追加処理がある。

**本調査のデモ**　`compare` はデータ幅 `t=ceil(log₂ b)` にガード1ビットを加える。ガードだけを全レーンで立てた値を H とする。各レーンのデータ x,y に対して `0 ≤ x,y < b ≤ 2^t` が必要である。

```text
1 ≤ 2^t + x − y ≤ 2^(t+1) − 1
flags = (((X | H) − Y) & H) >> t
```

各レーンの結果が幅に収まるため、隣から借りずに比較できる。ガードが残る条件は `x ≥ y`。全レーンで y を1にすれば `nonzero` は立ったフラグの数から非ゼロ桁数を得る。フラグの位置はレーン幅ずつ離れている。幅2ビットだけで `01 00 − 00 01` を引くと `00 11` となり、上位にも借りが及ぶ。デモは非負の BigInt で計算し、パックや検査の費用もかかる。

| b | データ幅 t | ガード込み | デモで拒否するデータ符号（十進） |
|---:|---:|---:|---|
| 3 | 2 | 3 | 3 |
| 4 | 2 | 3 | なし |
| 5 | 3 | 4 | 5、6、7 |
| 6 | 3 | 4 | 6、7 |
| 7 | 3 | 4 | 7 |

**実装や著者の報告**　表の符号制限はこのデモに固有である。ビット面を使う実装は同じ桁位置のビットを複数ワードに分ける。

- 3値の [Douglas W. Jones][bct] の “Binary-Coded Ternary” と “BCT to Binary Conversion” は `00,01,10` を 0,1,2 に割り当て、32ビットに16桁を格納する。並列版 `bct_to_bin` は隣接桁を `low + 3×high` でまとめ、以降も幅を倍にする。掲載コードの最後の段には `acc >> 8` とある。上位16ビットを抽出する段なので16のシフトが必要と考えられる。引用範囲は符号と合成原理に限る。
- 4値の [BWA v0.7.17、bwt.c][bwa] の `__occ_aux` は対象記号の2ビットに応じて一致フラグを作り、加算と乗算で数える。`bwt_occ` は番兵を別扱いし、末尾の無効位置を0埋めしたときは記号0の個数を補正する。区間の端を含む規約にも注意が要る。
- 4・5値の [Gottlieb・Reinert（2025）][rank] の “Rank operations on strings”、図7–8、Listing 1 は各記号を `ceil(log₂ σ)` 枚のビット面に分け、一致条件に従って反転と AND で位置を復元する。“Evaluating strings” の表2では4・5記号を含む rank の実験を報告した。
- 6値の [Anderson・Wheeler（2021）][awfm] の “Bitwise symbol matching”、表1、“Strided bit vector data format” は核酸4種、曖昧記号、番兵を3ビットで表す。1の数が1または2の符号を使うので未使用は `000,111`。256記号を複数の AVX2 ベクトルに分ける方式で、1ワードに隣接レーンを置く方式とは配置が違う。
- 3・5・7値の [Boothby・Bradshaw（2009）][field] の §§3, 4.1–4.2, 5 は有限体のビットスライス演算と行列積の実測を報告する。F₇ は `8 ≡ 1 (mod 7)` を使い、3ビット加算の繰り上がりを最下位へ戻す。F₅ は `fold5` を用いる。冗長な表現を許す設計であり、大小比較に使う正規の 0〜b−1 とは前提が違う。

## 3. 記号列の rank / select

**原典の方式**　[Ferragina・Manzini・Mäkinen・Navarro][seq]（著者版 §§3.1.2, 3.1.4, 3.2.1.1、pp.9, 11–14）は、多記号列の問い合わせと r 分木の wavelet tree を扱う。rank は根から葉へ、select は葉から根へたどる。定理3.2の範囲は列長 n、記号数 σ に対して `2 ≤ r ≤ min(σ,√n)`。短い例にその計算量の保証を移すことはできない。

**本調査のデモ**　`index` は各記号の出現位置を昇順で持つ。記号 a が m 回現れたとき、`rank(a,i)` は位置が i 未満の件数を二分探索し、`select(a,k)` は0始まりの k 番目の位置を直接読む。該当する出現がなければ −1。位置の総数は n で、木の分岐数は該当しない。線形走査と比べて構築・格納を先に行い、問い合わせをそれぞれ `O(log(m+1))` 比較と定数回の参照で済ませる。[Claude・Navarro][positions] §3.3 も位置列内の二分探索で rank を求めるが、対象は分割した列の中の同一記号に限られる。

| 出典と該当箇所 | rank が数える範囲 | select の出現番号 / 返す位置 |
|---|---|---|
| [Vigna][word] §2、[qwt][qwt] `QWT256`、本調査 | 0始まりの `[0,i)` | 0始まり / 0始まり |
| [Ferragina ほか][seq] §3 冒頭 | 1始まりの `[1,i]` | 1始まり / 1始まり |
| [SDSL-lite v2.1.1][sdsl] `wt_int::rank(i,c)`、`select(i,c)` | 0始まりの `[0,i)` | 1始まり / 0始まり |

**実装や著者の報告**

- 3記号の [Fischer・Peters（2015）][trit] §§3.1, 4.1（pp.69–72、[本文][tritfull]）は、子の列の終端・実ノード・参照用のノードを0・1・2で表す。5桁が `3^5=243` 通りなので1バイトに入る。rank は標本と表引き、select は標本の二分探索を使う。記号数3は子の最大数を表さない。
- 4・5記号の実測は上記の [Gottlieb・Reinert 表2][rank] を参照。任意の小さな整数列なら [SDSL-lite][sdsl] にも、各段で1ビットずつ分岐し rank と select を行う実装がある。
- 6記号の [qwt 0.3.4][qwt] の `QWT256::from`、`rank`、`select` の例では 0〜5 の6記号を4分木で検索する。例の列では記号0の2回目は位置3にあるため、`select(0,1)` が `Some(3)` を返す。
- 最大7記号の例は [SeqAn3 チュートリアル][tutorial] にある `bi_fm_index<dna5, text_layout::collection>` の構成から算出した。[dna5][dna] は A,C,G,T,N の5文字。[fm_index.hpp][fm]（閲覧版 3.4.3-rc.1、125–141、214–236、322–373行）の処理により文字を1〜5、区切りを6に置き、[SDSL 用の番兵][fmtype] に0を使う。5文字すべてが現れれば内部で7種類になる。7種類全てを通常の検索語にできるという意味はなく、7記号を指定した rank / select の実測も未確認である。

## 二値編の実装を確認する箇所

- **SWAR popcount**　[Vigna][word] §3 の Algorithm 1 は2・4・8ビットの小計と乗算を使う。[CPython 3.13.0 の `int_bit_count_impl`][pylong] は `popcount_digit` を経て [`_Py_popcount32`][pybits] を呼ぶ。GCC・Clang 系では組み込み関数、他の分岐では32ビット SWAR を使い、乗算結果を32ビットへ切り詰めてから上位8ビットを読む。
- **ゼロバイト・区切り文字**　[glibc 2.39 の汎用 C 実装][fza] では `find_zero_low` は存在判定に使え、全位置の厳密なマスクには `find_zero_all` を使う。16ビットに縮めると `x=0x0100` に対して `(x−0x0101) & ~x & 0x8080` は借りのため `0x8080` になる。ゼロバイトは1個だけで、厳密なマスクは `0x0080`。文字照合は `find_eq_low`、`find_eq_all` が XOR 後に同じ判定を行う。実際の呼び出しは [`__strlen`][strlen]、[`__memchr`][memchr]、[`has_zero`・`has_eq`][fzb] を参照。対象 CPU ごとに選ばれる実装は未確認。
- **rank / select**　[Vigna][word] §3 の rank9 は64ビット8語を1ブロックとし、累積数とブロック内の小計を使う。§5 の Algorithm 2 は語内の1をバイト単位から絞り込む。単一語で立ったビットを順に消す簡易な select と、上記の索引付きの探索では必要な前処理が違う。

## 未確認点と再検索用の語

| 対象 | 未確認の範囲 | 探索語 |
|---|---|---|
| 3〜7値の集合 | 上限ごとに専用の桁を設け、上記全演算を実装した製品 | `bounded multiset multiplicity complement`、`m-bounded packed multiset intersection difference counter` の m に 2,3,4,5,6 を指定 |
| 3〜7値の並列演算 | 同じガード付き比較を各基数で採用した実装、物理多値レーン | `ternary packed trits SIMD`、`BWA 2-bit __occ_aux`、`DNA5 rank SWAR`、`AWFM-index six symbols`、`F7 bitslicing arithmetic`、`broadword k-bit comparisons` |
| 3〜7記号の索引 | 各記号数と同数の分岐を使った実測。特に7記号を明示した select | `ternary rank select LOUDS`、`rank strings alphabet 4 5`、`qwt rank select`、`alphabet size 7 FM-index rank`、`SeqAn3 dna5 delimiter sentinel` |

[bag]: https://www.uav.ro/jour/index.php/tamcs/article/download/2146/1930#page=3
[counter]: https://github.com/python/cpython/blob/v3.13.0/Lib/collections/__init__.py#L495-L815
[word]: https://vigna.di.unimi.it/ftp/papers/Broadword.pdf
[bct]: https://homepage.cs.uiowa.edu/~jones/ternary/bct.shtml
[bwa]: https://github.com/lh3/bwa/blob/v0.7.17/bwt.c#L87-L116
[rank]: https://link.springer.com/article/10.1186/s13015-025-00291-9
[awfm]: https://link.springer.com/article/10.1186/s13015-021-00204-6
[field]: https://arxiv.org/pdf/0901.1413#page=4
[seq]: https://www.cs.helsinki.fi/u/vmakinen/papers/talg07.pdf#page=7
[positions]: https://dcc.uchile.cl/~gnavarro/ps/spire08.1.pdf#page=6
[sdsl]: https://github.com/simongog/sdsl-lite/blob/v2.1.1/include/sdsl/wt_int.hpp#L339-L448
[trit]: https://doi.org/10.1007/978-3-319-15612-5_7
[tritfull]: https://yupinglu.me/files/WALCOM2015.pdf#page=93
[qwt]: https://docs.rs/qwt/0.3.4/qwt/index.html
[tutorial]: https://docs.seqan.de/seqan3/main_user/tutorial_read_mapper.html
[dna]: https://docs.seqan.de/seqan3/main_user/classseqan3_1_1dna5.html
[fm]: https://docs.seqan.de/seqan3/main_user/fm__index_8hpp_source.html
[fmtype]: https://docs.seqan.de/seqan3/main_dev/group__search__fm__index.html
[pylong]: https://github.com/python/cpython/blob/v3.13.0/Objects/longobject.c#L5849-L5894
[pybits]: https://github.com/python/cpython/blob/v3.13.0/Include/internal/pycore_bitutils.h#L89-L130
[fza]: https://github.com/bminor/glibc/blob/glibc-2.39/sysdeps/generic/string-fza.h#L24-L64
[fzb]: https://github.com/bminor/glibc/blob/glibc-2.39/sysdeps/generic/string-fzb.h#L23-L43
[strlen]: https://github.com/bminor/glibc/blob/glibc-2.39/string/strlen.c#L26-L44
[memchr]: https://github.com/bminor/glibc/blob/glibc-2.39/string/memchr.c#L35-L75
