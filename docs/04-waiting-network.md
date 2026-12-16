# 04 待ち方と通信

**概要:** 操作（`click`・`fill` など）と `expect(locator)` は自動で待つので、ほとんどの場合は待ちを書きません。値を取り出すメソッドと、通信そのものを確かめたいときだけ明示的に待ちます。`waitForTimeout` は使いません。

## 自動で待つもの

- **操作:** 要素が現れ、表示され、動きが止まり、他の要素に隠れておらず、有効になるまで待ってから操作します（[actionability](https://playwright.dev/docs/actionability)）。
- **`expect(locator)`:** 条件を満たすまでリトライします（既定 5 秒。`expect(x).toBeVisible({ timeout: 10_000 })` で個別に延ばせる）。

```ts
await frame.getByRole('button', { name: '検索' }).click();
await expect(frame.locator('#result-count')).toHaveText('1 件');   // API の応答と表の描画を待つ
```

## 明示的に待つもの

| 待ち方 | 使いどころ |
| --- | --- |
| `locator.waitFor({ state })` | `'visible'`（既定）・`'hidden'`・`'attached'`・`'detached'` |
| `page.waitForURL(url)` | ページ遷移を待つ |
| `page.waitForResponse(条件)` | API の応答を待つ・中身を確かめる |
| `page.waitForRequest(条件)` | 送ったリクエストを確かめる |
| `page.waitForFunction(fn)` | ブラウザ内の任意の条件 |
| `page.waitForLoadState('networkidle')` | 通信が落ち着くまで（最後の手段） |

`textContent()`・`allTextContents()`・`count()` は **待ちません**（0 件でもそのまま返る）。先に表示を待ちます。

```ts
await expect(frame.locator('#result-count')).toHaveText(/\d+ 件/);
const codes = await frame.locator('#result-body .code').allTextContents();
```

### 応答の待ち受けは操作の「前」に始める

```ts
const response = page.waitForResponse(
  (r) => r.url().includes('/api/items/16') && r.request().method() === 'POST',
);                                             // ここでは await しない
await dialog.getByRole('button', { name: 'OK' }).click();
expect((await response).ok()).toBe(true);
```

操作の後に待ち受けを始めると、応答が先に返ってきて取り逃がすことがあります。

## page.route() で通信を差し替える

本物では再現しにくいエラーや、特定のデータの画面を作れます。`$.ajax`・`$.getJSON`・`fetch` のどれでも同じです。

```ts
// エラーにする
await page.route('**/api/items/16', (route) => route.fulfill({ status: 500 }));

// メソッドで分ける（GET はそのまま通す）
await page.route('**/api/items/16', (route) =>
  route.request().method() === 'POST' ? route.fulfill({ status: 500 }) : route.continue(),
);

// データを差し替える
await page.route('**/api/items?*', (route) => route.fulfill({ json: [] }));

// 本物の応答を少し書き換える
await page.route('**/api/items/1', async (route) => {
  const response = await route.fetch();
  const json = await response.json();
  await route.fulfill({ response, json: { ...json, memo: '差し替え' } });
});
```

## API を直接呼ぶ

画面を通さずにデータを準備・確認したいときは `request` フィクスチャを使います。config の `baseURL` と `extraHTTPHeaders` が効きます。

```ts
test('API で確認', async ({ request }) => {
  const res = await request.get('/api/items/1');
  expect(res.ok()).toBe(true);
  expect((await res.json()).code).toBe('ORD-2026-001');
});
```

## やってはいけないこと

```ts
await page.waitForTimeout(1000);   // ✕ 遅いうえ、環境が遅いと足りずに失敗する
```

「何が起きるのを待ちたいか」を考えて、`expect` か上の `waitFor〜` に書き換えます。
