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

## 枠（iframe）の探し方

画面項目定義の「枠」は、その画面が入っている iframe（または frameset の frame）を書く欄です。**iframe の中の要素は `page.locator()` では探されない**ので、枠が抜けていると「要素が見つからない」で失敗します。項目を調べる前に、まず枠を確かめます。

1. **Elements タブでたどる:** 項目を右クリック →「検証」。選ばれた行から上へたどり、`#document` のすぐ上にある `<iframe …>` / `<frame …>` タグの `id`（無ければ `name`）を控えます。さらに上にも `#document` があれば入れ子なので、外側の枠も控えます。
2. **Console で一覧を出す:** Console に次を貼ると、今のページにある枠の id・name・src が一覧で出ます。

   ```js
   [...document.querySelectorAll('iframe,frame')].map(f => ({ id: f.id, name: f.name, src: f.src }))
   ```

   入れ子の内側の枠は、外側の枠に切り替えてから（3.）実行すると出ます。
3. **項目がどの枠にあるか確かめる:** Console 左上の「**top**」プルダウンで枠を選び、`document.querySelector('#項目のid')` を実行します。要素が出ればその枠、`null` なら別の枠です（`top` で `null` なら iframe の中です）。
4. **定義に書く:**

   | 枠の状態 | 「枠」に書くもの |
   | --- | --- |
   | iframe に id がある | `#content-frame` |
   | id が無く name がある | `iframe[name="main"]`（frameset なら `frame[name="main"]`） |
   | 入れ子 | 外側から `#外側 → #内側` |
   | iframe の中ではない | `なし` |

   メニューと業務画面のように 1 つのページに枠が複数あるときは、画面ごとに別の「## 画面」として書き、それぞれに枠を書きます（記入例の「受注メニュー」と「受注検索」）。

### 枠が分からないとき: すべての枠から探す

`page.frames()` はページ内のすべての枠（入れ子も含む。先頭はページ本体）を返します。調べたい項目がどの枠にあるかを、テストの中で探せます。

```ts
// 調査用: 各枠に #keyword がいくつあるかを表示する（npx playwright test ファイル名 で実行し、出力を見る）
for (const frame of page.frames()) {
  console.log(frame.name() || '(top)', frame.url(), await frame.locator('#keyword').count());
}

// 操作に使う場合: 見つかった枠が 1 つだけであることを確かめてから使う
await expect(page.frameLocator('#content-frame').locator('#keyword')).toBeVisible(); // 先に画面の表示を待つ
const found = [];
for (const frame of page.frames()) {
  if ((await frame.locator('#keyword').count()) > 0) found.push(frame);
}
expect(found).toHaveLength(1);
await found[0].locator('#keyword').fill('アオバ');
```

sample-jquery の受注検索では `(top) … 0`、`menu-frame … 0`、`content-frame … 1` と出て、#keyword が content-frame にあると分かります。

注意:

- **待たない:** `count()` はその瞬間の数を返すだけなので、枠の読み込みが終わる前だと 0 になります。画面の表示を待ってから探します。
- **遅い:** 枠の数だけ探すので、項目ごとに使うとテストが遅くなります。
- **誤検出:** 同じ id が複数の枠にあると、どれか 1 つに決まりません（上の例では `toHaveLength(1)` で失敗させています）。
- **テンプレートの標準には入れない:** 枠が分かったら画面項目定義の「枠」に書き、生成されるテストは `frameLocator` を使います。この書き方は枠を調べるときの道具として使います。

## 記入のコツ

- **指定方法の選び方:** id があれば id が一番確実です（開発者ツール（F12）で要素を選ぶと見えます）。id が無いときは、入力欄なら「ラベル」（`<label for>` がある）か「表の行」（表の左のセルに文字だけ）、ボタン・リンクなら「表示名」、メッセージなら「文字」を選びます。ラベルが結びついているかは、ラベルの文字をクリックして入力欄にカーソルが移るかで分かります。
- **「確認」の行を必ず入れる:** 操作だけではテストになりません。遷移・文字・件数など、何が起きれば合格かを 1 行ずつ書きます。
- **画面名と項目名はそろえる:** イベント定義の「画面」「対象」は画面項目定義と同じ文字で書きます。違うと AI は TODO にします。
- 操作を増やしたいとき（ファイル選択、ドラッグなど）は `operations.md` に 1 行足せば、以後の生成に反映されます。
