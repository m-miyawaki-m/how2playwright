# 画面定義からテストを作る（testgen）

**概要:** 「画面項目定義」と「イベント定義」の 2 つの Markdown を書いて AI に渡すと、Playwright のテスト（spec.ts）ができる仕組みです。AI は [operations.md](./operations.md)（操作 → コードの対応表）に従って書くので、毎回同じ形のコードになります。

```
画面項目定義（screen-items.md）  ┐
イベント定義（events.md）        ├─▶ AI ─▶ tests/generated/xxx.spec.ts
対応表（operations.md）          ┘
```

## ファイル

| ファイル | 内容 |
| --- | --- |
| [templates/screen-items.md](./templates/screen-items.md) | 画面項目定義の記入用テンプレート（画面の URL・iframe・目印、項目名 / 指定方法 / id・画面の文字 / 種類） |
| [templates/events.md](./templates/events.md) | イベント定義の記入用テンプレート（No / 画面 / 操作 / 対象 / 値） |
| [inspect.md](./inspect.md) | 画面項目定義の調べ方（指定方法の判定フロー、開発者ツール・Inspector での HTML の調べ方） |
| [operations.md](./operations.md) | 操作（開く・入力・選択・クリック・確認…）と Playwright コードの対応表 |
| [examples/order/](./examples/order/) | sample-jquery の受注管理を例にした記入例 |
| [../tests/generated/order.spec.ts](../tests/generated/order.spec.ts) | 記入例から作ったテスト（5 ケース） |
| [../.claude/skills/playwright-testgen/SKILL.md](../.claude/skills/playwright-testgen/SKILL.md) | Claude Code 用のスキル（作り方の手順とルール） |

## 使い方

1. `templates/` の 2 ファイルをコピーして記入する（例: `testgen/examples/customer/screen-items.md` と `events.md`）。id やラベルの調べ方は [inspect.md](./inspect.md)。
2. AI に渡す。
   - **Claude Code（このリポジトリを開いた状態）:** 「`testgen/examples/customer/` の 2 ファイルからテストを作って」と頼むと、スキル `playwright-testgen` が使われます。生成後にテストの実行まで行います。
   - **チャットの AI:** 2 ファイルと `operations.md` を添付し、下のプロンプトを送ります。
3. できた spec を `tests/generated/` に置いて `npx playwright test tests/generated/` で実行する。

### チャットの AI に送るプロンプト

```text
添付の「画面項目定義」と「イベント定義」から、Playwright（TypeScript）のテストを 1 ファイル作ってください。
- コードは添付の operations.md（操作 → コードの対応表）の書き方だけを使う
- 要素は画面項目定義の「指定方法」（id / ラベル / 表の行 / 表示名 / 文字）に従い、operations.md の「要素の指定方法」のコードで探す
- 定義に無い要素や、対応表に無い操作は推測せず // TODO: コメントを残す
- テストケース 1 つにつき test() を 1 つ。各手順の前に「// No. 画面: 手順」のコメントを付ける
- iframe は画面項目定義の「枠」を page.frameLocator() で使う
- baseURL と認証ヘッダーは playwright.config.ts で設定済みなので書かない
最後に TODO の一覧（定義に足すべきもの）を箇条書きで出してください。
```

## 記入のコツ

- **指定方法の選び方:** id があれば id が一番確実です（開発者ツール（F12）で要素を選ぶと見えます）。id が無いときは、入力欄なら「ラベル」（`<label for>` がある）か「表の行」（表の左のセルに文字だけ）、ボタン・リンクなら「表示名」、メッセージなら「文字」を選びます。ラベルが結びついているかは、ラベルの文字をクリックして入力欄にカーソルが移るかで分かります。
- **「確認」の行を必ず入れる:** 操作だけではテストになりません。遷移・文字・件数など、何が起きれば合格かを 1 行ずつ書きます。
- **画面名と項目名はそろえる:** イベント定義の「画面」「対象」は画面項目定義と同じ文字で書きます。違うと AI は TODO にします。
- 操作を増やしたいとき（ファイル選択、ドラッグなど）は `operations.md` に 1 行足せば、以後の生成に反映されます。
