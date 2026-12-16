# 02_jquery_static: jQuery の静的ページ

HTML の要素は最初からすべて書かれていて、jQuery が **表示・非表示やクラスを切り替える** タイプのページをテストします。
既存の業務システムでよく見かける形です。

- テスト（見本）: [jquery-static.spec.ts](./jquery-static.spec.ts)（タブ、アコーディオン、入力チェック、文字数カウンターのある画面を想定）

> **注意:** 練習用の画面（`site/`）は削除しました。このフォルダの spec は **書き方の見本** で、`npm test` では実行しません。実際の画面に合わせて URL と locator を書き換えて使います。

## ポイント 1: jQuery のセレクターがそのまま使える

`page.locator()` には CSS セレクターを渡せるので、jQuery の `$('...')` で使っているセレクターを流用できます。

```ts
// jQuery:     $('#email').hasClass('invalid')
await expect(page.locator('#email')).toHaveClass(/invalid/);

// jQuery:     $('#counter').text()
await expect(page.locator('#counter')).toHaveText('5 / 100');
```

ただし `:visible`、`:eq()` など jQuery 独自の擬似クラスは CSS ではないため使えません。
代わりに Playwright の書き方を使います。

| jQuery | Playwright |
| --- | --- |
| `$('.item:eq(1)')` | `page.locator('.item').nth(1)` |
| `$('.item:first')` | `page.locator('.item').first()` |
| `$('.item:contains("A")')` | `page.locator('.item').filter({ hasText: 'A' })` |
| `$('#x').is(':visible')` | `await expect(page.locator('#x')).toBeVisible()` |

## ポイント 2: 表示・非表示とクラスの確認

jQuery の `.show()` / `.hide()` / `.addClass()` / `.removeClass()` の結果は次のように確認します。

```ts
await expect(page.locator('#panel-faq')).toBeVisible();
await expect(page.locator('#panel-news')).toBeHidden();
await expect(page.getByRole('tab', { name: 'よくある質問' })).toHaveClass(/active/);
await expect(header).toHaveAttribute('aria-expanded', 'true');
```

`toHaveClass('active')` は class 属性全体との**完全一致**なので、ほかのクラスも付いている要素では `/active/` のように正規表現を使います。

## ポイント 3: アニメーションは待たなくてよい

`slideToggle(400)` や `fadeIn(600)` のアニメーションがあっても、`expect` が条件を満たすまでリトライするので、固定の待ち時間は不要です。

```ts
await header.click();
// await page.waitForTimeout(500);  ← 不要。遅くなるうえ、環境によっては足りずに失敗する
await expect(body).toBeVisible();
```

また `click()` は、対象の要素が表示されていて、動きが止まり、ほかの要素に隠れていないことを確かめてからクリックします（[自動待機 / actionability](https://playwright.dev/docs/actionability)）。

## ポイント 4: jQuery のイベントも発火する

`fill()` は `input` イベントを、`click()` は本物のクリックを発生させるので、jQuery の `.on('input')` や `.on('click')` のハンドラはそのまま動きます。

## ポイント 5: page.evaluate() でブラウザ内の値を見る

`page.evaluate()` の中の関数はブラウザ上で実行されるので、`window.jQuery` などページ内の変数を参照できます。

```ts
const version = await page.evaluate(() => (window as any).jQuery?.fn.jquery);
expect(version).toMatch(/^3\./);
```

画面に出ない内部状態を確認したいときに便利ですが、**画面で確認できることは locator + expect で確認する**のが基本です。

## 次へ

→ [03_dynamic_dom](../03_dynamic_dom/README.md): JavaScript で要素を後から作るページをテストする
