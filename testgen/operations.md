# 操作 → Playwright コード対応表

**概要:** イベント定義の「操作」1 行を、Playwright のコード 1〜2 行に置き換えるための表です。AI（スキル）はこの表だけを使ってテストを書きます。表にない操作が出てきたら、推測で書かずに `// TODO:` を残します。

## 共通のルール

- **要素の指定:** 画面項目定義の `id` を使い `locator('#id')` と書きます。id が無い項目は、項目定義の「id」欄に書いた CSS セレクター（`.detail-button` など）をそのまま使います。項目定義に無い要素は使いません。
- **iframe:** 画面に「枠」が書いてあれば、その画面の要素は `page.frameLocator('枠')` から探します。枠が「なし」なら `page` から探します。
- **待ち:** `click()` や `expect()` は自動で待つので、`waitForTimeout` などの固定の待ちは書きません。
- **1 テストケース = 1 つの `test()`**。各手順の前に `// No. 画面: 手順の内容` のコメントを付けます。

以下の表では、枠のある画面の locator を `f`（`const f = page.frameLocator('#content-frame')` など）と書いています。

## 操作

| 操作 | イベント定義の書き方（例） | コード |
| --- | --- | --- |
| 開く | 受注検索 を開く | `await page.goto('/order.html?screen=search');`（URL は項目定義の画面の URL） |
| 入力 | キーワード に「アオバ」を入力 | `await f.locator('#keyword').fill('アオバ');` |
| 選択 | 区分 で「ソフトウェア」を選択 | `await f.locator('#category').selectOption({ label: 'ソフトウェア' });`（表示されている文字で選ぶ） |
| チェック | 同意する をチェック | `await f.locator('#agree').check();`（ラジオボタンも `check()`） |
| チェックを外す | 同意する のチェックを外す | `await f.locator('#agree').uncheck();` |
| クリック | 検索 をクリック | `await f.locator('#search-button').click();`（ボタン・リンク・メニュー共通） |
| クリック（行を指定） | 「ORD-2026-009」の行の 詳細 をクリック | `await f.locator('#result-body tr').filter({ hasText: 'ORD-2026-009' }).locator('.detail-button').click();`（行の入れ物は項目定義の「表」の行） |
| キー | キーワード で Enter | `await f.locator('#keyword').press('Enter');` |
| 標準ダイアログ OK | （alert / confirm が出る操作の後に書く） | `page.once('dialog', (d) => d.accept());` を**ダイアログが出る操作の前**に書く |
| 標準ダイアログ キャンセル | 同上 | `page.once('dialog', (d) => d.dismiss());` を同じく前に書く |

- 画面の中に HTML で作ったダイアログ（項目定義の種類が「ダイアログ」）は、中の OK・キャンセルボタンを普通の「クリック」で押します。標準ダイアログは `window.alert` / `confirm` のときだけです。

## 確認（期待結果）

| 操作 | イベント定義の書き方（例） | コード |
| --- | --- | --- |
| 確認: 遷移 | 受注一覧 に遷移する | `await expect(f.locator('#screen-title')).toHaveText('受注一覧');`（項目定義の画面の「目印」を使う） |
| 確認: 表示 | 確認ダイアログ が表示される | `await expect(f.locator('#confirm-dialog')).toBeVisible();` |
| 確認: 非表示 | 確認ダイアログ が閉じる | `await expect(f.locator('#confirm-dialog')).toBeHidden();` |
| 確認: 文字 | 件数 が「1 件」 | `await expect(f.locator('#result-count')).toHaveText('1 件');`（一部が合えばよいと書いてあれば `toContainText`） |
| 確認: 値 | キーワード が「さくら」（空なら「」） | `await expect(f.locator('#keyword')).toHaveValue('さくら');` |
| 確認: 選択 | ステータス が「対応中」 | `await expect(f.locator('#detail-status option:checked')).toHaveText('対応中');` |
| 確認: 件数 | 一覧の行 が 3 行 | `await expect(f.locator('#result-body tr')).toHaveCount(3);` |
| 確認: 有効 / 無効 | 更新 が押せない | `await expect(f.locator('#update-button')).toBeDisabled();`（押せる: `toBeEnabled()`） |
| 確認: チェック | 同意する がチェックされている | `await expect(f.locator('#agree')).toBeChecked();`（外れている: `not.toBeChecked()`） |
| 確認: フォーカス | キーワード にカーソルがある | `await expect(f.locator('#keyword')).toBeFocused();` |
| 確認: URL | URL が order.html | `await expect(page).toHaveURL(/order\.html/);`（ページ全体が変わるとき） |

## 書かないもの

- `page.waitForTimeout()`（固定の待ち）、`force: true`、`try / catch` による失敗の握りつぶし
- 項目定義に無い id・クラス名の推測。足りないときは `// TODO: 項目定義に「○○」がありません` と書いて止める
