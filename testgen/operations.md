# 操作 → Playwright コード対応表

**概要:** イベント定義の「操作」1 行を、Playwright のコード 1〜2 行に置き換えるための表です。AI（スキル）はこの表だけを使ってテストを書きます。表にない操作が出てきたら、推測で書かずに `// TODO:` を残します。

## 共通のルール

- **要素の指定:** 画面項目定義の「指定方法」に従います（下の「要素の指定方法」）。項目定義に無い要素は使いません。
- **iframe:** 画面に「枠」が書いてあれば、その画面の要素は `page.frameLocator('枠')` から探します。枠が「なし」なら `page` から探します。枠が `#外側 → #内側` のように入れ子なら `page.frameLocator('#外側').frameLocator('#内側')` とつなぎます。
- **待ち:** `click()` や `expect()` は自動で待つので、`waitForTimeout` などの固定の待ちは書きません。
- **1 テストケース = 1 つの `test()`**。各手順の前に `// No. 画面: 手順の内容` のコメントを付けます。

## 要素の指定方法

画面項目定義の「指定方法」列で、要素の探し方を決めます。「id・画面の文字」列には、id 方式なら id を、それ以外なら画面に出ている文字を書きます（空なら項目名と同じ文字とみなします）。下の表の `○○` がその文字です。

| 指定方法 | 使う場面 | コード |
| --- | --- | --- |
| id（空欄も id） | id が付いている | `f.locator('#keyword')`。「id・画面の文字」が `.` で始まる CSS セレクターならそのまま `f.locator('.detail-button')` |
| ラベル | `<label for="…">` で入力欄と結びついている | `f.getByLabel('○○', { exact: true })` |
| 表の行 | ラベルが結びついていない。表の左のセルに文字、右のセルに入力欄（Struts などに多い） | `f.getByText('○○', { exact: true }).locator('xpath=following-sibling::*[1]').locator('input, select, textarea')` |
| 表示名 | ボタン・リンク（種類で決める） | ボタン: `f.getByRole('button', { name: '○○', exact: true })`、リンク: `f.getByRole('link', { name: '○○', exact: true })` |
| 文字 | メッセージや見出しなど、文字そのもので探す | `f.getByText('○○', { exact: true })`（一部の一致でよいと書いてあれば `exact` を外す） |

- `exact: true` を付けるのは、「検索」が「検索条件に戻る」に、「受注番号」が「受注番号（枝番）」に一致してしまうのを防ぐためです。
- 「表の行」は、文字のセルの**右隣のセル**の入力欄を指します。`locator('tr', { hasText: '○○' })` のように行で探すと、レイアウト用の外側の表の行にも一致して複数の要素に当たるため使いません。左のセルに「*」などの印が付いている場合は、印も含めた文字を「画面の文字」に書きます。
- 下の表のコードは id 方式で書いています。ほかの方式の項目では、`f.locator('#…')` の部分を上の表のコードに置き換えます（例: `await f.getByLabel('キーワード', { exact: true }).fill('アオバ');`）。
- 「確認: 選択」は `option:checked` を付けるため、`f.getByLabel('区分', { exact: true }).locator('option:checked')` のように後ろにつなげます。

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
| スクショ | 受注一覧 のスクショ（値に名前を書いてもよい） | `await page.screenshot({ path: test.info().outputPath('05-受注一覧.png') });` と `await test.info().attach('05-受注一覧', { path: test.info().outputPath('05-受注一覧.png') });` の 2 行。名前は `No を 2 桁-画面名`（値があれば `No-値`） |

- **スクショ:** テストの最後の 1 枚は config（`screenshot: 'on'`）が自動で撮るので、途中の画面を残したいところにだけ書きます。保存先は `test-results/<テスト名>/` で、HTML レポートにも手順の順に並びます。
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
- 項目定義に無い id・クラス名・文字の推測、指定方法の変更（id があってもラベルで書く、など）。足りないときは `// TODO: 項目定義に「○○」がありません` と書いて止める
