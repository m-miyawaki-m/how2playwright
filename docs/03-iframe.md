# 03 iframe・frame の中を操作する

**概要:** `page.getBy...()` はそのページ自身の要素しか探しません。iframe の中は `frameLocator()` で枠に入ってから探します。「要素が見つからない」原因で一番多いのがこれです。

```ts
// iframe 要素を指す CSS（id・name・title など）を渡す
const menu = page.frameLocator('#menu-frame');
const frame = page.frameLocator('iframe[name="content-frame"]');

await menu.getByRole('button', { name: '受注管理' }).click();
await frame.getByLabel('キーワード').fill('アオバ');
await expect(frame.locator('#result-count')).toHaveText('1 件');

// iframe 要素の locator から入る書き方（title で探せる）
const frame2 = page.getByTitle('業務画面').contentFrame();

// 入れ子はつなげる
const inner = page.frameLocator('#outer').frameLocator('#inner');

// 古い frameset の <frame> も同じ
const left = page.frameLocator('frame[name="menu"]');
```

## ポイント

- **枠の中身が切り替わっても、`frameLocator` はそのまま使えます。** 検索 → 一覧 → 詳細のように iframe の中だけが遷移しても、作り直す必要はありません。
- **ページ全体の遷移は `page` で確認します。** iframe 内のリンクでも `target="_top"` ならページ全体が変わるので、`await expect(page).toHaveURL(...)` で確かめます。
- **キーボード操作は `page.keyboard` でも iframe に届きます。** フォーカスがある要素に送られます。
- **iframe の URL を知りたいとき:** `page.frame({ name: 'content-frame' })?.url()`。`frameLocator` ではなく Frame オブジェクトを使います（待たないので、表示を確認してから使う）。
- **ダイアログや通信の待ち受けは `page` に対して行います。** iframe の中で起きた `confirm()` も `page.on('dialog')` に届き、iframe からの通信も `page.waitForResponse()` / `page.route()` で扱えます。

## Selenium との違い

`driver.switchTo().frame()` と `switchTo().defaultContent()` の行き来は不要です。`frameLocator` で直接中を指し、外のページは `page` のまま使えます。
