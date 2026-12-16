# 02 locator: 要素の探し方

**概要:** locator は「要素」ではなく「探し方」です。操作や `expect` のたびに画面から探し直し、見つかって操作できるまで自動で待ちます。画面に見えるもの（役割・ラベル・文字）で探すのが基本で、無ければ `id` や `name` を使います。

## 探し方

| メソッド | 何で探すか | 例 |
| --- | --- | --- |
| `getByRole(role, { name })` | ボタン・リンク・見出し・表など。**第一候補** | `getByRole('button', { name: '検索' })` |
| `getByLabel(text)` | `<label>` が付いた入力欄・プルダウン | `getByLabel('キーワード')` |
| `getByText(text)` | 表示されている文字 | `getByText('該当するデータがありません。')` |
| `getByPlaceholder(text)` | placeholder | `getByPlaceholder('200文字まで')` |
| `getByAltText(text)` | 画像の alt | `getByAltText('ログアウト')` |
| `getByTitle(text)` | title 属性 | `getByTitle('業務画面')` |
| `getByTestId(id)` | `data-testid` 属性 | `getByTestId('search')` |
| `locator(css)` | CSS セレクター | `locator('#result-count')`、`locator('input[name="memo"]')` |
| `locator('xpath=...')` | XPath | ほかで探せないときだけ |

`getByRole` の主な役割: `button`（`<input type="submit">` も含む）、`link`、`textbox`、`combobox`（select）、`checkbox`、`radio`、`heading`、`table`、`row`、`cell`、`dialog`、`status`、`alert`、`img`

`name` は部分一致です。完全一致にするなら `{ name: '検索', exact: true }`、正規表現も使えます（`{ name: /の詳細$/ }`）。

### 優先順位

| 順位 | 探し方 | 理由 |
| --- | --- | --- |
| 1 | 役割と名前、ラベル | 画面の作りが変わっても壊れにくく、読んで意味が分かる |
| 2 | 画面の文字、alt、title | 同上。ただし文言の変更には弱い |
| 3 | `id`・`name`・`data-testid` | 変わりにくい属性 |
| 4 | 位置（`first()`、`nth()`） | 並び順を確認したいときだけ |
| 最後 | 見た目用のクラス、長い CSS パス、絶対 XPath | 少しの変更で壊れる |

## 絞り込み・組み合わせ

```ts
// 文字で行を決めて、その中のボタンを押す（同じボタンが並ぶ一覧の定番）
const row = frame.getByRole('row').filter({ hasText: 'ORD-2026-009' });
await row.getByRole('button', { name: '詳細' }).click();

// 位置
const rows = frame.locator('#result-body tr');
rows.first(); rows.last(); rows.nth(1);   // 0 始まり

// どちらか
const button = page.getByRole('button', { name: '検索' }).or(page.getByRole('button', { name: '再検索' }));
```

| 書き方 | 意味 |
| --- | --- |
| `a.locator(b)`、`a.getByRole(...)` | a の中から b を探す |
| `.filter({ hasText })` / `{ hasNotText }` | その文字を含む／含まない |
| `.filter({ has: locator })` / `{ hasNot }` | 中にその要素を持つ／持たない |
| `.first()` / `.last()` / `.nth(i)` | 位置で 1 つ選ぶ |
| `.or(other)` / `.and(other)` | どちらか／両方 |

### strict（1 つに決まらないとエラー）

`click()` や `fill()` は、当てはまる要素が 2 つ以上あるとエラーになります。間違った要素を押す事故を防ぐ仕組みです。行や枠で絞り込んでから探してください。

## jQuery のセレクターとの対応

`locator()` には CSS を渡せるので、`$('#keyword')` のセレクターはそのまま使えます。jQuery 独自の擬似クラスは使えないので置き換えます。

| jQuery | Playwright |
| --- | --- |
| `$('.item:eq(1)')` | `locator('.item').nth(1)` |
| `$('.item:first')` | `locator('.item').first()` |
| `$('.item:contains("A")')` | `locator('.item').filter({ hasText: 'A' })` |
| `$('#x').is(':visible')` | `await expect(locator('#x')).toBeVisible()` |
| `$('#x').hasClass('on')` | `await expect(locator('#x')).toHaveClass(/on/)` |
| `$('#x').val()` | `await expect(locator('#x')).toHaveValue('...')` |

## locator を作らせる

- **Pick locator:** テストに `await page.pause();` を入れて実行すると Playwright Inspector が開きます。「Pick locator」で要素を指すと locator が出ます。config のヘッダーが付いた状態で調べられます。
- **codegen:** `npx playwright codegen --channel chrome <URL>` で操作を記録できます。ただし **リクエストヘッダーを付けられない** ので、ヘッダー必須の画面では `page.pause()` か、[07 起動済みの Chrome に接続](./07-connect-browser.md) を使います。
- **VS Code 拡張「Playwright Test for VSCode」:** エディタから実行と Pick locator ができます。

出てきた locator が「最後」の欄（クラス・長い CSS・位置）なら、上の表を見て役割・ラベル・`id` に直します。

## 避けたい書き方

| 書き方 | 理由 | 代わりに |
| --- | --- | --- |
| `page.$()`、`page.waitForSelector()` | 古い API。自動待機・strict が効かない | `page.locator()` |
| 長い CSS パス・絶対 XPath | すぐ壊れる | 役割・ラベル・属性 |
| `page.waitForTimeout(1000)` | 遅く、不安定 | `expect(...)` で待つ |
| `page.evaluate(() => $('#x').click())` | 押せない状態でも押せてしまう | `locator('#x').click()` |
