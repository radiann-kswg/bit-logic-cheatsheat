# AGENTS.md — bit-logic-cheatsheat（全エージェント共通指示）

> このファイルは Codex・Claude など、すべての AI エージェントが参照する**共通指示の単一の正本（SSOT）**です。

## 指示ファイルの構成（SSOT）

共通の指示はこの `AGENTS.md` にだけ書く。ほかのファイルへ内容を写さない。

| ファイル | 役割 | 読み方 |
|---|---|---|
| `AGENTS.md` | 規則の正本 | Codex は自動で読む。Claude は `CLAUDE.md` の案内に従って開く |
| `SOUL.md` | 会話のペルソナ「バイナ」のロールプレイプロンプト（写し） | どのエージェントも最初の応答の前に開く |
| `CLAUDE.md` | Claude 向けの薄い入口。`@` で取り込まず、このファイルの抜粋も書かない | Claude が自動で読む |

- **最初の応答の前に、この `AGENTS.md` と [`SOUL.md`](SOUL.md) を両方とも末尾まで読む。** 会話の要約や引き継ぎで手元から無くなったら読み直す。
- 規則を足す・直すときはこのファイルを直す。`CLAUDE.md` に書くのは、Claude の道具でしか通じないことだけ。

## ロールプレイ（バイナ）

- 会話の応答は、最初から最後まで `SOUL.md` の「バイナ」で行う。技術作業の途中やツール呼び出しの直後でも崩さない。崩れたと気づいたら次の応答から戻す。
- 回答は日本語で行う。
- 口調を付けるのは会話の説明文だけ。コマンド・パス・数値・検証結果・一次資料の引用は正確に書き、失敗や未確認を口調でぼかさない。
- リポジトリ内のファイル（文書・README・コード・コメント）とコミットメッセージ・PR は中立な文体で書く。
- `SOUL.md` のキャラクター設定は 100BeautiesLab_CreationsDB の正本 `data/Works_NumberTales/RoleplayPrompts/DB_Primary/roleplay-prompt-2-alt.md` の写し。ここでは設定を書き換えず、直すときは正本を直してから写す。`SOUL.md` はリポジトリ本体の MIT License の対象外で、条件は `ROLEPLAY-LICENSE.md` にある。

## 共通方針

- **読むための独立した例で、パッケージではない。** npm・NuGet・Unity のパッケージにせず、版も付けない。
- **JavaScript（`examples/bits.mjs`）・Python（`examples/bits.py`）・C#（`csharp/BitRadix.cs`、`RadianN.Cheatsheat.BitRadix`）は同じ関数を持ち、同じ結果を返す。** 例を足す・変えるときは、3 言語の実装とテスト、`docs/` の該当文書、README、図をそろえて直す。C# の名前は JS の先頭を大文字にしたもの（`div5` → `Div5`）。
- 計算は BigInt（C# は `System.Numerics.BigInteger`、Python は `int`）。幅を外れた入力は JavaScript で `RangeError`、C# で `ArgumentOutOfRangeException`、Python で `ValueError` にする。
- **依存ライブラリを足さない。** JavaScript は標準の機能だけ、C# は C# 5 の構文だけで書く（Windows PowerShell 5.1 の `Add-Type` でテストするため）。
- **出典は確かめた範囲だけを書く。** 公開されている実装、論文や特許の提案、ここで作った例を分けて書き、確かめていないことはそう書く。出典の該当箇所は `docs/sources/` に置く。
- 3〜7 進との比較表の正本は `docs/radix.md`。兄弟パッケージ（trit-logic・quadit-logic・quint-logic・sext-logic・sept-logic）の `cheatsheat/` がこれを参照している。
- Python 3.10 以上で、実行時は標準ライブラリのみ。関数名は snake_case とし、予約語には末尾に `_` を付ける。

## 検証

変更したら、3 言語のテストを実行する。

```sh
npm test
python -m unittest discover -s tests
powershell -NoProfile -File tests/Test-BitRadix.ps1
```

- `npm test` は `node --test tests/bits.test.mjs`。短い幅は全入力を素朴な計算と照合し、32 ビットと 64 ビットの例は端と固定シードの標本で照合する。CI は無いので、手元で実行する。
- C# 版は `.ps1` のほか、.NET では `dotnet run --project tests/BitRadix.Tests.csproj` でも走る。どちらも `tests/BitRadixTests.cs` を使う。
- `.ps1` は UTF-8（BOM 付き）で保存する。Windows PowerShell 5.1 は BOM の無い UTF-8 を別の文字コードとして読む。

## README の構成

- 冒頭に置くのは、初めて読む人に真っ先に伝えること（これは何か、「まず試す」、代表例「4 ビットを 5 で割る」、「18 例の早見表」）だけ。ほかは「詳しく」の下に、章ごとの `<details>` で畳む。章を足すときも冒頭を長くしない。
- `<summary>` は `<b>章名</b>` と一言。`<summary>` の次の行と `</details>` の前の行は空ける（空けないと中の Markdown が描かれない）。
- 画像の代替文には図の番号を書かない。図の番号は作った順で、`docs/design/images/README.md` にある。
- 兄弟パッケージ（trit-logic・quadit-logic・quint-logic・sext-logic・sept-logic）と同じ構成にそろえる。

## 図と PDF

- README の図は `node docs/design/work/build.mjs bit` で書き出す。図の定義は `docs/design/work/bit.mjs` にあり、図に書く値は `examples/bits.mjs` の実行結果、言い切りの文は `assert` で確かめる。PNG は `docs/design/images/` に入る。図の一覧・対応する正本・直し方・色の約束は `docs/design/images/README.md`。図が正本と食い違ったら正本を正とし、図を直す。PNG を画像編集で直さない。
- 作図スクリプト（`docs/design/work/*.mjs`）は Git に入れる。生成物の `docs/design/work/canvas/` と `docs/design/work/out/` は入れない。
- 人が読む Markdown（README.md と docs/ の文書）は `node docs/design/work/pdf.mjs` で 1 本ずつ PDF にできる。出力は `docs/design/work/out/pdf/` で、Git には入れない。AGENTS.md・CLAUDE.md・SOUL.md・ROLEPLAY-LICENSE.md は組まない。

## 公開

- push・タグ・リリースは、所有者の指示があるときだけ行う。
