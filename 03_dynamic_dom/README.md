# 03_dynamic_dom: JS で要素を動的に作るページ

最初の HTML には「入れ物」しかなく、ボタンを押したり API の応答が返ってきたりしてから、jQuery が要素を **後から作る** ページをテストします。
「テストを書いたら、要素がまだ無くて失敗する」という悩みが一番出やすいパターンです。

- 想定する画面
  - API（`api/products.json`）から 0.8 秒遅れて商品一覧の表を作る
  - TODO の追加・完了・削除（イベント委譲、`fadeOut` → `remove`）
  - クリックでモーダルを作って `body` に追加する
- テスト（見本）: [dynamic-dom.spec.ts](./dynamic-dom.spec.ts)

> **注意:** 練習用の画面（`site/`）は削除しました。このフォルダの spec は **書き方の見本** で、`npm test` では実行しません。実際の画面に合わせて URL と locator を書き換えて使います。

## ポイント 1: locator は「探し方」なので、先に作ってよい

locator を作った時点では要素を探しません。**操作や expect をしたときに初めて探し、見つかるまで待ちます。**
なので、まだ存在しない要素の locator を先に作っておけます。

```ts
const dialog = page.getByRole('dialog', { name: '利用規約' });
await expect(dialog).toHaveCount(0);   // まだ無い

await page.getByRole('button', { name: '利用規約を表示' }).click();
await expect(dialog).toBeVisible();    // 作られるまで待つ
```

## ポイント 2: 自動待機に任せる（まずはこれ）

```ts
await page.getByRole('button', { name: '商品を読み込む' }).click();
await expect(page.locator('.product-row')).toHaveCount(5);   // 0.8 秒後に作られるが、そのまま書ける
```

`expect(locator)` も `click()` / `fill()` などの操作も、要素が現れるまで自動で待ちます（初期設定で `expect` は 5 秒、操作はテストのタイムアウトまで）。
多くの場合、**明示的な待ちは書かなくて大丈夫**です。

## ポイント 3: 明示的に待つ方法

自動で待たない処理の前や、「消えるまで待つ」などをはっきり書きたいときに使います。

| 待ち方 | 使いどころ |
| --- | --- |
| `locator.waitFor({ state })` | `state` は `'visible'`（既定）/ `'hidden'` / `'attached'` / `'detached'` |
| `page.waitForResponse(url)` | API の応答を待つ。応答の中身も確認できる |
| `page.waitForFunction(fn)` | ブラウザ側の任意の条件が true になるまで待つ |
| `page.waitForURL(url)` | 画面遷移を待つ |

### `allTextContents()` などの前は `waitFor` で待つ

`textContent()`・`allTextContents()`・`count()` などの「値を取り出すメソッド」は、自動で待ちません（特に `all〜` や `count()` は要素が 0 個でもそのまま返ります）。

```ts
await page.locator('#product-table').waitFor();   // 表が出るまで待つ
const names = await page.locator('.product-row td:first-child').allTextContents();
```

### 要素が DOM から消えるのを待つ

```ts
await row.getByRole('button', { name: '削除' }).click();
await row.waitFor({ state: 'detached' });   // fadeOut → remove() が終わるまで
```

### `waitForResponse` はクリックの「前」に待ち受けを始める

```ts
const responsePromise = page.waitForResponse('**/api/products.json');  // await しない
await page.getByRole('button', { name: '商品を読み込む' }).click();
const response = await responsePromise;
expect(response.status()).toBe(200);
```

クリックの後に `waitForResponse` を始めると、応答が先に返ってきて取り逃がすことがあります。

## ポイント 4: page.route() で API を差し替える

本物のサーバーを用意しなくても、テストの中で API の応答を自由に決められます。
エラー時の画面のように、本物では再現しにくいケースのテストに便利です。

```ts
// データを差し替える
await page.route('**/api/products.json', (route) =>
  route.fulfill({ json: [{ id: 99, name: 'テスト商品', price: 1 }] }),
);

// サーバーエラーを再現する
await page.route('**/api/products.json', (route) => route.fulfill({ status: 500 }));
```

`$.getJSON` / `$.ajax` / `fetch` のどれで通信していても同じように差し替えられます。

## ポイント 5: 後から作られた要素の中を操作する

同じ形の行がいくつも作られる場合は、`filter` で目的の行に絞り込んでから、その中を探します。

```ts
const row = page.locator('#todo-list li').filter({ hasText: '掃除する' });
await row.getByRole('checkbox').check();
await expect(row).toHaveClass(/done/);
```

複数の要素のテキストは、配列でまとめて確認できます。

```ts
await expect(page.locator('#todo-list li')).toHaveText(['牛乳を買う削除', 'メールを返す削除']);
```

## やってはいけないこと: 固定時間の待ち

```ts
await page.waitForTimeout(1000);   // ✕
```

- 早く終わっても必ず 1 秒待つので、テストが遅くなる
- PC や CI が遅いと 1 秒では足りず、たまに失敗する（不安定なテストになる）

「何が起きるのを待ちたいのか」を考えて、`expect` や上の `waitFor〜` で書き直しましょう。

## 次のステップの例

- `npx playwright codegen` で実際の業務画面を操作し、生成されたコードを読んでみる
- `test.step()` でテストを手順ごとに区切る
- Page Object パターンで、画面ごとの操作をクラスにまとめる

## 次へ

→ [04_connect_browser](../04_connect_browser/README.md): 実環境のアプリにつなぐ 3 パターン（URL を開く / 起動済み Chrome に接続 / 画面操作）
