# Morton 順の矩形検索と範囲外のキー

H. Tropf, H. Herzog、[Multidimensional Range Search in Dynamically Balanced Trees](https://www.vision-tools.com/h-tropf/multidimensionalrangequery.pdf)、*Angewandte Informatik* 2/1981、pp. 71–77。確認日 2026-12-15（JST）。以下の区間は両端を含み、添字のない数は十進で示す。

## 原論文の二進例

**軸の順序**　[p. 73、図5・6](https://www.vision-tools.com/h-tropf/multidimensionalrangequery.pdf#page=3) では右に x、下に y が増える。`(1,0)` のキーは 2、`(0,1)` は 1 で、最下位ビットは y に属する。[例12](../cases/layout.md#case-12) の `morton` は x を最下位に置くため、原図の座標 `(x,y)` を `morton(y,x)` に渡す。

**範囲の絞り込み**　[§4、p. 74、図9](https://www.vision-tools.com/h-tropf/multidimensionalrangequery.pdf#page=4) の矩形は `3 ≤ x ≤ 5`、`5 ≤ y ≤ 10`。両隅 `(3,5)` と `(5,10)` のキーは 27 と 102 だが、その間のレコード 58 は `(7,4)` で矩形の外にある。[p. 75 の探索手順](https://www.vision-tools.com/h-tropf/multidimensionalrangequery.pdf#page=5) は、このレコードを調べた時点で二分探索木の各部分木に渡す候補区間を絞る。

| 矩形内のキーに対する条件 | 原図の座標 | キー | 部分木に渡す区間 |
|---|---|---:|---|
| 58 より小さい最大値 `LITMAX` | (5,7) | 55 | [27,55] |
| 58 より大きい最小値 `BIGMIN` | (3,8) | 74 | [74,102] |

矩形の全18点を例12で符号化して昇順に並べると、55 の次は 74 になる。したがって 56〜73 を以後の探索から除ける。残る区間にも範囲外のキーがある。例えば 28 は `(2,6)` である。`BIGMIN` は検索矩形と現在のキーから決まる下限であり、そのキーのレコードが木に存在するとは限らない。

## 三進の例との関係

[本調査の桁順](codes.md)で各軸を三進2桁とし、`2 ≤ x ≤ 3`、`2 ≤ y ≤ 3` の4点を調べる。キーは `0022₃, 0120₃, 1002₃, 1100₃`（8, 15, 29, 36）。区間 `[8,36]` は `36−8+1 = 29` 個のキーを含み、うち25個は矩形外にある。例えばキー 9 から見た次の矩形内のキーは 15 である。

原論文の [p. 76 の判定表](https://www.vision-tools.com/h-tropf/multidimensionalrangequery.pdf#page=6) は二進のビットを調べる。[この 2〜7 進の例](../radix.md#morton-range) は桁対で区画を分割し、矩形内に収まる連続区間を直接求める。上の29個は整数区間の長さで、木を訪れた回数や処理時間を表さない。
