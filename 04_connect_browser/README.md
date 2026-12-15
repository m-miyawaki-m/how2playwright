# 04_connect_browser: 実環境のアプリにつなぐ 3 パターン

WebLogic などのサーバー上で動いている既存アプリを相手にするときの、よく使う 3 パターンです。

**接続した Chrome でも、操作や確認の書き方は 01〜03 とまったく同じです**（`getByLabel`、`click`、`expect` など）。
違うのは「ブラウザをどこから持ってくるか」だけです。

## 3 パターンの比較

| 項目 | 1. URL を開くだけ | 2. URL に接続 | 3. 画面操作 |
| --- | --- | --- | --- |
| ブラウザを起動するのは | Playwright | 人（デバッグモードで起動） | 人（2 と同じ Chrome） |
| ブラウザの持ち主 | Playwright（テスト後に自動で閉じる） | 人（テスト後も開いたまま） | 人（テスト後も開いたまま） |
| 取得方法 | `page` フィクスチャ | `chromium.connectOverCDP()` → 既存タブ | 2 と同じ |
| テストで受け取るもの | `page` | `cdpPage`（自作フィクスチャ） | `cdpPage` |
| 最初の画面 | 空白 → `goto` で開く | 今開いている画面 → `goto` で開き直す | 今開いている画面のまま（`goto` しない） |
| Cookie・ログイン状態 | 毎回まっさら | 人がログインした状態を引き継ぐ | 人がログインした状態を引き継ぐ |
| config の `use`（`baseURL` など） | 効く | 効かない（完全な URL を書く） | 効かない |
| 並列実行 | できる | できない（1 つずつ） | できない（1 つずつ） |
| 前のテストの影響 | 受けない | 受ける | 受ける（最初に画面を確認する） |
| 事前準備 | なし | Chrome を `--remote-debugging-port` と `--user-data-dir` 付きで起動 | 2 に加えて対象画面を開いておく |
| 実行コマンド | `npm run test:04` | `npm run test:04:connect` | `npm run test:04:connect` |
| 向いている用途 | 繰り返し流す自動テスト、ログイン不要な画面 | ログインや証明書の手順が自動化しにくい環境 | 手で途中まで進めた画面の続きの確認、デバッグ |

## アプローチ別のコード

### 1. URL を開くだけ

```ts
import { test, expect } from '@playwright/test';

test('URL を開く', async ({ page }) => {
  await page.goto('http://appserver:7001/myapp/');
  await expect(page.getByRole('heading').first()).toBeVisible();
});
```

### 2. URL に接続（起動済みの Chrome に割り込んで URL を開く）

```ts
import { test, expect, chromium } from '@playwright/test';

test('起動済みの Chrome で URL を開く', async () => {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const page = browser.contexts()[0].pages()[0];   // 既存のウィンドウの最初のタブ

  await page.goto('http://appserver:7001/myapp/');
  await expect(page.getByRole('heading').first()).toBeVisible();

  await browser.close();   // 接続を切るだけ。Chrome は閉じない
});
```

### 3. 画面操作（接続した画面をそのまま使う）

```ts
import { test, expect, chromium } from '@playwright/test';

test('今の画面をそのまま操作する', async () => {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const page = browser.contexts()[0].pages()[0];

  // goto しない。まず目的の画面か確認する
  await expect(page).toHaveURL(/myapp\/menu/);

  await page.getByLabel('ユーザー名').fill('taro');
  await page.getByRole('button', { name: '検索' }).click();
  await expect(page.getByRole('status')).toContainText('件');

  await browser.close();
});
```

2 と 3 の接続処理は毎回同じなので、このリポジトリでは [cdp-fixture.ts](./cdp-fixture.ts) にまとめ、テストでは `cdpPage` を受け取るだけにしています（[仕組み](#仕組み) を参照）。

練習用に、接続先の URL は既定で 01 のログイン画面（`http://localhost:3000/01_basics/site/`）にしています。
実際のアプリで試すときは、環境変数 `TARGET_URL` で URL を指定します。

## パターン 1: URL を開くだけ

```bash
npm run test:04
```

01〜03 と同じ普通のテストです。Playwright が Chrome を新しく起動するので、毎回 Cookie もログイン状態も無い状態から始まります。

実際のアプリを開く場合（PowerShell の例）:

```powershell
$env:TARGET_URL = "http://appserver:7001/myapp/"
npm run test:04
```

## パターン 2・3: 起動済みの Chrome に接続する

ログインや事前の画面遷移を人が手で済ませてから、その画面にテストを「割り込ませて」動かしたいときに使います。

### 手順 1: Chrome をデバッグモードで起動する

**いつも使っている Chrome とは別のプロファイル（`--user-data-dir`）を必ず指定します。**
最近の Chrome は、普段使いのプロファイルのままではデバッグ用ポートを開けません。

Windows（コマンドプロンプト）:

```bat
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir=C:\temp\chrome-debug
```

Mac:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-debug
```

起動できたかは、別の Chrome で http://localhost:9222/json/version を開くと確認できます（JSON が表示されれば OK）。

### 手順 2: 対象の画面を開く

起動した Chrome で対象のアプリを開き、必要ならログインしておきます。
練習のときは `npm run serve` でサーバーを起動し、http://localhost:3000/01_basics/site/ を開きます。

### 手順 3: テストを実行する

```bash
npm run test:04:connect
```

- パターン 2 のテストが、接続したタブで `TARGET_URL` を開きます
- パターン 3 のテストが、そのタブの画面にそのまま入力・クリック・確認をします
- テストが終わっても Chrome とタブは閉じません（接続を切るだけです）

接続先のポートを変えたときは `CDP_URL` を指定します（例: `CDP_URL=http://localhost:9333`）。

## 仕組み

接続部分は [cdp-fixture.ts](./cdp-fixture.ts) にまとめています。テストでは `page` の代わりに `cdpPage` を受け取るだけです。

```ts
import { test, expect } from './cdp-fixture';

test('接続した画面を操作する', async ({ cdpPage }) => {
  await cdpPage.getByRole('button', { name: 'ログイン' }).click();
});
```

フィクスチャの中身は次のとおりです。

```ts
const browser = await chromium.connectOverCDP('http://localhost:9222'); // 起動済み Chrome に接続
const context = browser.contexts()[0];   // 既存のウィンドウ
const page = context.pages()[0];         // 既存のタブ
// …テスト…
await browser.close();                   // 接続を切るだけ（Chrome は閉じない）
```

## 注意点

- **テストは 1 つずつ順番に実行します。** 1 つの Chrome・1 つのタブを共有するので、並列で動かすと画面を取り合います。`npm run test:04:connect` は `--workers=1` で実行し、テストファイル内も `test.describe.configure({ mode: 'serial' })` で直列にしています。
- **`baseURL` は効きません。** Playwright が作ったブラウザではないため、`playwright.config.ts` の `use` の設定（`baseURL` など）は接続したタブには反映されません。`goto` には完全な URL を書きます。
- **前のテストの続きから始まります。** 画面の状態は毎回リセットされないので、パターン 3 のように「今どの画面か」を最初に `expect(cdpPage).toHaveURL(...)` で確かめると、失敗したときに原因が分かりやすくなります。
- **`npm test` には含まれません。** 接続用のテストはファイル名を `*.cdp.spec.ts` にして、`cdp` プロジェクトに分けています。デバッグモードの Chrome が無いときに `npm test` が失敗しないようにするためです。
- **デバッグ用ポートは、そのポートに届く人なら誰でもブラウザを操作できます。** 作業が終わったらデバッグモードの Chrome は閉じてください。

## 次へ

→ [05_locator](../05_locator/README.md): locator の使い方（概念・主な手法・業務画面での使い分け）
