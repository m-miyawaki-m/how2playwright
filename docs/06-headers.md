# 06 リクエストヘッダー（ModHeader の代わり）

**概要:** ブラウザでは ModHeader で付けているヘッダーを、Playwright では `extraHTTPHeaders` で付けます。ページ・iframe・jQuery の通信・API すべてのリクエストに付きます。

## すべてのテストに付ける（playwright.config.ts）

```ts
export default defineConfig({
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:3000',
    extraHTTPHeaders: {
      [process.env.AUTH_HEADER_NAME || 'X-Auth-User']: process.env.AUTH_HEADER_VALUE || 'taro',
    },
  },
});
```

このリポジトリの [playwright.config.ts](../playwright.config.ts) はこの形です。ヘッダー名や値は環境変数で変えられます。

```powershell
$env:AUTH_HEADER_NAME = "X-Employee-Id"; $env:AUTH_HEADER_VALUE = "E0001"; npm test
```

## 一部のテストだけ変える・外す

```ts
test.describe('ヘッダー無し', () => {
  test.use({ extraHTTPHeaders: {} });           // config の値を上書き
  test('403 になる', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(403);
  });
});
```

## テストの中で別の値を使う

```ts
// 新しいコンテキスト（別のブラウザのような環境）ごとに指定する
const context = await browser.newContext({ extraHTTPHeaders: { 'X-Auth-User': 'hanako' } });
const page = await context.newPage();
// …
await context.close();

// 今のページに後から付ける・変える
await page.setExtraHTTPHeaders({ 'X-Auth-User': 'jiro' });
```

## 特定の URL にだけ付ける

```ts
await page.route('**/api/**', (route) =>
  route.continue({ headers: { ...route.request().headers(), 'X-Auth-User': 'taro' } }),
);
```

## ヘッダー以外の認証

| 方式 | 書き方 |
| --- | --- |
| Basic 認証 | `use: { httpCredentials: { username: 'u', password: 'p' } }` |
| ログイン画面 | 一度ログインして `await page.context().storageState({ path: 'auth.json' })` で保存し、`use: { storageState: 'auth.json' }` で使い回す（`auth.json` は Git に入れない） |
| クライアント証明書 | `use: { clientCertificates: [{ origin: 'https://...', pfxPath: 'cert.pfx', passphrase: '...' }] }` |

## 注意

- `extraHTTPHeaders` は **Playwright が起動したブラウザ** にだけ効きます。起動済みの Chrome に接続したタブには効かないので、`page.setExtraHTTPHeaders()` で付けます（[07](./07-connect-browser.md)、[tests/cdp-fixture.ts](../tests/cdp-fixture.ts)）。
- `codegen` にはヘッダーを付ける設定がありません。locator を調べるときはテストに `page.pause()` を入れて Pick locator を使います。
