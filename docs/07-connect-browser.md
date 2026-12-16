# 07 起動済みの Chrome に接続する（CDP）

**概要:** 人がデバッグモードで起動した Chrome に `chromium.connectOverCDP()` で接続すると、開いている画面（ログイン済み・ModHeader 有効など）をそのままテストやスクリプトで操作できます。操作や確認の書き方は普通のテストと同じです。

## いつ使うか

| | Playwright が起動（普通のテスト） | 起動済みの Chrome に接続 |
| --- | --- | --- |
| ブラウザ | 毎回まっさら、テスト後に閉じる | 人が起動したもの。テスト後も開いたまま |
| ログイン・拡張機能（ModHeader など） | 無い（config で用意する） | 人が用意した状態を引き継ぐ |
| config の `use`（`baseURL`・`extraHTTPHeaders`） | 効く | **効かない**（完全な URL を書く、ヘッダーは `setExtraHTTPHeaders`） |
| 並列実行 | できる | できない（1 つずつ） |
| 向いている用途 | 繰り返し流す自動テスト | 自動化しにくいログインの後の確認、手で進めた画面の続き、調査 |

## 手順

1. **Chrome をデバッグモードで起動する。** いつもと別のプロファイル（`--user-data-dir`）が必須です。

   ```bat
   "C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir=C:\temp\chrome-debug
   ```

   ```bash
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-debug
   ```

   http://localhost:9222/json/version に JSON が出れば起動できています。
2. **その Chrome で対象の画面を開く**（必要ならログイン・ModHeader の設定）。
3. **実行する:** `npm run test:connect`（`--workers=1` で 1 つずつ実行）

## コード

```ts
import { test, expect, chromium } from '@playwright/test';

test('接続して操作する', async () => {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const page = browser.contexts()[0].pages()[0];    // 既存ウィンドウの最初のタブ

  await expect(page.locator('#menu-frame')).toBeVisible();   // goto しないなら、まず今の画面を確かめる
  await page.frameLocator('#menu-frame').getByRole('button', { name: '受注管理' }).click();

  await browser.close();                            // 接続を切るだけ。Chrome は閉じない
});
```

このリポジトリでは接続処理を [tests/cdp-fixture.ts](../tests/cdp-fixture.ts) にまとめ、テストは `cdpPage` を受け取るだけにしています（例: [tests/connect.cdp.spec.ts](../tests/connect.cdp.spec.ts)）。フィクスチャでは接続中だけ `page.setExtraHTTPHeaders()` でヘッダーも付けるので、ModHeader が無くても表示できます。

## 注意

- **前のテストの続きから始まります。** 最初に「今どの画面か」を `expect` で確かめると、失敗の原因が分かりやすくなります。
- **`npm test` には含めません。** ファイル名を `*.cdp.spec.ts` にして、config の `cdp` プロジェクトに分けています。
- **接続先のポートを変えたら** `CDP_URL=http://localhost:9333` のように指定します。
- **デバッグ用ポートは、届く人なら誰でもブラウザを操作できます。** 終わったら閉じてください。
- 途中で止めて locator を調べるなら、テストに `await cdpPage.pause();` を入れます。
