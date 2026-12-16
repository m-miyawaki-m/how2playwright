# 01_basics: Playwright の基礎

Playwright のテストは、ほぼ次の 3 つの組み合わせでできています。

1. **`page.goto()`** でページを開く
2. **locator** で操作・確認したい要素を探す
3. **`expect()`** で期待どおりかを確認する

- テスト（見本）: [basics.spec.ts](./basics.spec.ts)（素の JavaScript で書いたログインフォームと商品一覧を想定）

> **注意:** 練習用の画面（`site/`）は削除しました。このフォルダの spec は **書き方の見本** で、`npm test` では実行しません。実際の画面に合わせて URL と locator を書き換えて使います。

## 1. テストの書き方

```ts
import { test, expect } from '@playwright/test';

test('テストの名前', async ({ page }) => {
  await page.goto('/01_basics/site/');
  await expect(page).toHaveTitle(/01 基礎/);
});
```

- `page` は、テストごとに新しく用意されるブラウザのタブです。
- 操作はすべて非同期なので、`await` を付けます。付け忘れると、操作が終わる前に次の行へ進んでしまいます。
- `/01_basics/site/` のような相対パスは、`playwright.config.ts` の `baseURL`（環境変数 `BASE_URL` で指定）からの相対パスです。
- 同じ準備を毎回するときは `test.beforeEach` にまとめます。

## 2. locator（要素の探し方）

| 書き方 | 用途 | 例 |
| --- | --- | --- |
| `getByRole(role, { name })` | ボタン・リンク・見出しなど。**第一候補** | `page.getByRole('button', { name: 'ログイン' })` |
| `getByLabel(text)` | `<label>` が付いた入力欄 | `page.getByLabel('ユーザー名')` |
| `getByText(text)` | 表示されている文字 | `page.getByText('みかん')` |
| `getByPlaceholder(text)` | placeholder | `page.getByPlaceholder('例: taro')` |
| `getByTestId(id)` | `data-testid` 属性 | `page.getByTestId('login-result')` |
| `locator(css)` | CSS セレクター | `page.locator('#products .product')` |

`getByRole` や `getByLabel` は「利用者から見えるもの」で要素を探すので、HTML の構造やクラス名が変わってもテストが壊れにくくなります。
既存のページで適切なラベルや role が無い場合は、`locator('#id')` のように CSS セレクターを使っても問題ありません。

複数の要素から絞り込むこともできます。

```ts
const products = page.locator('.product');
products.first();                           // 最初
products.nth(1);                            // 2 番目（0 始まり）
products.last();                            // 最後
products.filter({ hasText: 'ぶどう' });       // 「ぶどう」を含むもの
products.filter({ hasText: 'ぶどう' }).locator('.price'); // その中の .price
```

## 3. 操作

```ts
await page.getByLabel('ユーザー名').fill('taro');        // 入力（既存の値は消える）
await page.getByLabel('ログイン状態を保持する').check(); // チェックを入れる
await page.getByLabel('権限').selectOption('editor');     // セレクトボックス
await page.getByRole('button', { name: 'ログイン' }).click();
```

## 4. expect（確認）

```ts
await expect(page).toHaveTitle(/01 基礎/);
await expect(page).toHaveURL(/about\.html$/);

const status = page.getByRole('status');
await expect(status).toBeVisible();
await expect(status).toHaveText('ようこそ、taro さん（編集者）');  // 完全一致
await expect(status).toContainText('ようこそ');                   // 部分一致
await expect(status).toHaveClass('message');
await expect(page.getByLabel('ユーザー名')).toHaveValue('taro');
await expect(page.locator('.product')).toHaveCount(3);
```

**`expect(locator)` は条件を満たすまで自動でリトライします**（初期設定では最大 5 秒）。
画面がすぐに変わらない場合でも、`sleep` のような待ち時間を書く必要はありません。

一方、`textContent()` や `allTextContents()` で値を取り出してから `expect(値)` で比べる場合は、**その瞬間の値**で 1 回だけ判定します。

```ts
const prices = await page.locator('.price').allTextContents();
expect(prices).toEqual(['120円', '80円', '300円']);   // リトライしない
```

画面が変化する可能性がある場所では、`expect(locator).toHaveText(...)` の形を使うのが基本です。

## 次へ

→ [02_jquery_static](../02_jquery_static/README.md): jQuery で表示を切り替えるページをテストする
