# 17–18　整数の桁上げと GF(2) の積

[一覧](../index.md) · [再現コード](../../examples/bits.mjs) · [差分テスト](../../tests/bits.test.mjs)

全例の出典確認日　2026-12-14（JST）。コードは本調査の独立例。入力は符号なし整数、右シフトはゼロ埋め、整数除算は切り捨て。対象 ISA による速度差は未測定。

![17〜18 の例。8 ビットの並列プレフィックスで 1・2・4 離れた区間と合成する網と 255 + 0 + 1 の桁上げ、3 × 3 の桁上がりのない積が 5 になること、CRC3 の剰余の求め方](../design/images/circuits.png)

<a id="case-17"></a>

## 17　キャリーを区間ごとに先読みする `add`

8ビットの a,b と入力キャリー c（0または1）を足し、出力キャリーを含む9ビットを返す。局所的な生成 G は AND、伝播 P は XOR。下位 L から上位 H へ続く区間のキャリー関数を合成する。

```text
G = GH OR (PH AND GL)
P = PH AND PL
carry_out = G OR (P AND c)
```

区間を 1→2→4→8 ビットへ拡大し、各桁の入力キャリーと元の局所 XOR の排他的論理和をとる。255+0+1 は全段を伝播し 256。8ビットに切れば 0。合成の上下を逆にすると、上位が停止・下位が生成のとき誤る。

リップルは8桁を順に待つ。ここでは3段の合成に並列化する代わりに結合器と配線が要る。CPU の通常の加算命令に対してこのシミュレーションが速いとはいえない。

[Brent・Kung §§3–4](https://maths-people.anu.edu.au/brent/pd/rpb060.pdf#page=2) は結合則と回路配置を扱う。[Yosys v0.50 `_90_lcu_brent_kung`](https://github.com/YosysHQ/yosys/blob/v0.50/techlibs/common/techmap.v#L209-L290) は論理合成での実装。デモは各段で全位置を更新する。[試作報告と他基数の資料](../sources/codes.md) を参照。

<a id="case-18"></a>

## 18　桁上がりのない積を CRC に使う `clmul` / `crc3`

ビット i は多項式の次数 i の係数を示す。8ビット同士の積は b の立っている位置 i ごとに `a << i` を XOR し、次数14までの15ビットを確保する。3×3 は整数なら 9。GF(2) では `(x+1)²=x²+1` なので 5。

1バイトの教材用 CRC は MSB 先頭、反転なし、初期値と最終 XOR は0、生成多項式は `x³+x+1`（1011₂）。メッセージに x³ を掛け、最高次から生成多項式をずらして XOR し、3ビットの剰余を読む。3 の場合は `11000 XOR 10110 XOR 01011 = 00101` で 5。積だけを下位3ビットに切ると 0 になる。生成多項式や入出力規約が異なる CRC の値とは比較できない。

逐次シフトと XOR を、[RISC-V Zbc の `clmul`・`clmulh`・`clmulr`](https://docs.riscv.org/reference/isa/v20260120/unpriv/b-st-ext.html) で語単位の積に置き換えられる。全幅積には上下が必要で、剰余計算も残る。[Linux `crc32_le_arch` / `crc32_be_arch`](https://github.com/torvalds/linux/blob/master/lib/crc/riscv/crc32.h) は利用条件に応じて経路を選び、[`crc_clmul_long`](https://github.com/torvalds/linux/blob/master/lib/crc/riscv/crc-clmul-template.h) で定数との積を使う。これは CRC32 の実装例。教材の CRC3 は直列レジスタと照合した。
