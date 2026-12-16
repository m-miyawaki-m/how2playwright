# 06_library: Selenium のようにライブラリとして使う

**概要:** Playwright は、テストランナー（`npx playwright test`）を使わずに、**普通の Node.js スクリプトからブラウザを操作するライブラリ**としても使えます。
Selenium WebDriver と同じ感覚で「起動 → 操作 → 読み取り → 終了」を自分で書く形です。
テストではない作業、たとえば **業務画面への一括入力、画面からのデータ取得、定型操作の自動化** に向いています。
追加のライブラリは不要で、すでに入っている `@playwright/test` からブラウザ操作の部分（`chromium`）だけを読み込んで使います。

- スクリプト:
  - [01-launch.js](./01-launch.js): Chrome を起動して入力・クリック・読み取り・スクリーンショット
  - [02-connect.js](./02-connect.js): デバッグモードで起動済みの Chrome に接続して、今の画面を操作
  - [03-scrape.js](./03-scrape.js): iframe の中の、JS で作られる表を読み取って CSV に保存
  - [04-batch.js](./04-batch.js): 複数のデータを 1 件ずつ続けて入力（確認ダイアログの OK も含む）
- 出力先: `06_library/output/`（Git には入りません）

```bash
npm run lib:01       # node 06_library/01-launch.js と同じ
npm run lib:02       # 04 の README の手順で Chrome をデバッグモードで起動してから
npm run lib:03
npm run lib:04
```

対象の画面の URL は `TARGET_URL` で指定します（PowerShell なら `$env:TARGET_URL = "http://appserver:7001/myapp/"`）。指定しないと止まります。
スクリプトの中の locator は、削除した練習用画面に合わせた見本なので、実際の画面に合わせて書き換えます。
Edge を使うときは `PW_CHANNEL=msedge`、画面を出さずに動かすときは `HEADLESS=1` を指定します。

---

## 1. 概念

### テストランナーとして使うか、ライブラリとして使うか

| 項目 | Playwright Test（01〜05） | ライブラリとして使う（06） |
| --- | --- | --- |
| 書き方 | `test('...', async ({ page }) => { ... })` | 普通の `async` 関数 |
| 実行 | `npx playwright test` | `node スクリプト.js` |
| ブラウザの起動と終了 | 自動（`page` を受け取るだけ） | 自分で `launch()` と `close()` を書く |
| 確認 | `expect()` が条件を満たすまで自動で待って判定 | 値を読み取って、自分で `if` などで判断する |
| 失敗したとき | 結果一覧に失敗として出て、次のテストへ進む | 例外で止まる（`try` / `finally` で後始末する） |
| 並列実行・レポート・リトライ | あり | なし（必要なら自分で書く） |
| 向いている用途 | 画面が正しく動くかの確認（テスト） | 画面を使った作業の自動化、データ取得 |

**locator・自動待機・iframe の扱いはどちらも同じ**です（[05_locator](../05_locator/README.md) の内容がそのまま使えます）。
違うのは「誰がブラウザを用意して、結果をどう判断するか」だけです。

### 基本の流れ

```js
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: false }); // 1. 起動
  try {
    const page = await browser.newPage();                                         // 2. タブを開く
    await page.goto('http://appserver:7001/myapp/');                              // 3. 画面を開く
    await page.getByLabel('社員番号').fill('1001');                               // 4. 操作する
    await page.getByRole('button', { name: '検索' }).click();
    console.log(await page.locator('#result').textContent());                    // 5. 読み取る
  } finally {
    await browser.close();                                                        // 6. 必ず閉じる
  }
})();
```

- Playwright の操作はすべて非同期なので、`async` 関数の中で `await` を付けて書きます。
- 途中でエラーが起きてもブラウザが残らないよう、`try` / `finally` で閉じます。

### Selenium との違い

- **待ち処理をほとんど書かなくてよい。** `click()` や `fill()` は、要素が現れて押せる状態になるまで自動で待ちます。Selenium の `WebDriverWait` や暗黙の待機に当たるものを毎回書く必要はありません。
- **要素は「探し方」で持つ。** locator は使うたびに画面から探し直すので、Selenium でよく起きる `StaleElementReferenceException`（画面が作り直されて要素が古くなる）が起きにくくなります。
- **iframe を「切り替える」必要がない。** `frameLocator()` で中を直接指せるので、`switchTo().frame()` と `switchTo().defaultContent()` の行き来が不要です。
- **ドライバーが不要。** chromedriver のバージョン合わせがありません。インストール済みの Chrome を `channel: 'chrome'` で直接使います。

### Selenium との対応表

| やりたいこと | Selenium（Java の例） | Playwright |
| --- | --- | --- |
| ブラウザ起動 | `new ChromeDriver()` | `chromium.launch({ channel: 'chrome' })` → `browser.newPage()` |
| 起動済み Chrome に接続 | `options.setExperimentalOption("debuggerAddress", "localhost:9222")` | `chromium.connectOverCDP('http://localhost:9222')` |
| URL を開く | `driver.get(url)` | `page.goto(url)` |
| 要素を探す | `driver.findElement(By.id("x"))` | `page.locator('#x')` |
| 名前・ラベルで探す | `By.name("empNo")`、`By.xpath(...)` | `page.locator('[name="empNo"]')`、`page.getByLabel('社員番号')` |
| 複数の要素 | `findElements(...)` | `locator.all()`、`locator.count()` |
| 入力 | `clear()` + `sendKeys("abc")` | `fill('abc')` |
| キー入力 | `sendKeys(Keys.ENTER)` | `press('Enter')` |
| クリック | `click()` | `click()` |
| セレクトボックス | `new Select(el).selectByValue("dev")` | `selectOption('dev')` |
| 文字を読む | `getText()` | `textContent()`、`innerText()` |
| 属性・入力値を読む | `getAttribute("value")` | `getAttribute('value')`、`inputValue()` |
| 表示されるまで待つ | `wait.until(ExpectedConditions.visibilityOf(el))` | 操作なら不要。明示するなら `locator.waitFor()` |
| iframe に入る | `driver.switchTo().frame("main")` | `page.frameLocator('iframe[name="main"]')` |
| アラート・確認ダイアログ | `driver.switchTo().alert().accept()` | `page.on('dialog', d => d.accept())`（**先に登録する**） |
| 新しいウィンドウ・タブ | `getWindowHandles()` + `switchTo().window(...)` | `context.waitForEvent('page')`、`context.pages()` |
| JavaScript 実行 | `executeScript("...")` | `page.evaluate(() => ...)` |
| スクリーンショット | `getScreenshotAs(OutputType.FILE)` | `page.screenshot({ path: 'x.png' })` |
| 終了 | `driver.quit()` | `browser.close()` |

---

## 2. 主な手法

### 2-1. ブラウザを用意する

```js
// インストール済みの Chrome を起動する（画面あり）
const browser = await chromium.launch({ channel: 'chrome', headless: false });
const page = await browser.newPage();

// デバッグモードで起動済みの Chrome に接続する（人がログインした画面を使う）
const browser = await chromium.connectOverCDP('http://localhost:9222');
const page = browser.contexts()[0].pages()[0];
// …
await browser.close();   // 接続した場合は「切断」だけ。Chrome は閉じない
```

接続の詳しい手順と注意点は [04_connect_browser](../04_connect_browser/README.md) にあります。

### 2-2. 操作する

```js
await page.getByLabel('部署').selectOption('dev');
await page.locator('input[name="empNo"]').fill('1003');
await page.locator('input[name="empNo"]').press('Enter');
await page.getByRole('button', { name: '検索' }).click();
await page.getByLabel('同意する').check();
```

### 2-3. 待つ

操作は自動で待つので、多くの場合は何も書きません。
「結果が出るのを待ってから読みたい」ときだけ、明示的に待ちます。

```js
// 要素が表示されるまで
await page.locator('#result tbody tr').first().waitFor();
// 特定の文字が出るまで
await page.getByRole('status').filter({ hasText: 'ようこそ' }).waitFor();
// 要素が消えるまで（「処理中…」の表示など）
await page.getByText('処理中').waitFor({ state: 'hidden' });
// 画面遷移が終わるまで
await page.waitForURL('**/menu');
```

**`textContent()` や `count()` などの読み取りは待たずに「その瞬間の値」を返します。** 読む前に、上のどれかで待っておきます。

### 2-4. 読み取る

```js
const text  = await page.locator('#count').textContent();          // 1 つの要素の文字
const names = await page.locator('#result td:nth-child(2)').allTextContents(); // 複数をまとめて
const value = await page.locator('input[name="empNo"]').inputValue(); // 入力欄の値

// 表を行ごとに配列にする
const data = [];
for (const row of await page.locator('#result tbody tr').all()) {
  data.push(await row.locator('td').allTextContents());
}
```

### 2-5. iframe・ダイアログ・新しいタブ

```js
// iframe の中（切り替え不要。戻す操作も不要）
const frame = page.frameLocator('iframe[name="main"]');
await frame.getByRole('button', { name: '検索' }).click();

// confirm() / alert() は、何もしないと自動で「キャンセル」される。OK したいなら先に登録する
page.on('dialog', (dialog) => dialog.accept());

// リンクで新しいタブが開く場合
const [newPage] = await Promise.all([
  page.context().waitForEvent('page'),
  page.getByRole('link', { name: '帳票を開く' }).click(),
]);
await newPage.waitForLoadState();
```

### 2-6. 保存する

```js
await page.screenshot({ path: 'output/screen.png', fullPage: true });
fs.writeFileSync('output/data.csv', '﻿' + csv);   // Excel で開くなら BOM 付き
```

---

## 3. 想定される利用方法

| 用途 | やり方 | サンプル |
| --- | --- | --- |
| 業務画面への一括入力 | 配列や CSV のデータを 1 件ずつ `fill` → `click`。1 件ごとに結果を確認して、失敗したら止める | [04-batch.js](./04-batch.js) |
| 画面からのデータ取得 | 検索して、表を行ごとに読み取り、CSV や JSON に保存 | [03-scrape.js](./03-scrape.js) |
| ログイン後の画面での作業 | 人がログインした Chrome に接続し、その画面から続きを自動で行う | [02-connect.js](./02-connect.js) |
| 定型操作・画面の記録 | 決まった手順で画面を開き、スクリーンショットを残す（日次の確認など） | [01-launch.js](./01-launch.js) |
| locator を調べる・試す | スクリプトの途中に `await page.pause()` を入れると、止まった画面で Pick locator が使える | [05_locator](../05_locator/README.md) の 2-4 |

### テストにするか、スクリプトにするか

- 「画面が**正しく動くか**を確かめたい」「何度も繰り返して結果一覧を見たい」 → **テスト**（01〜05）
- 「画面を使って**作業を片付けたい**」「データを取り出したい」 → **スクリプト**（06）

迷ったら、まずスクリプトで操作を作り、確認を `expect` に置き換えてテストに移す、という順でも問題ありません。locator と操作の書き方はそのまま使えます。

### 業務画面で使うときの注意

- **本番の画面に一括入力するときは、少ない件数で試してから。** 1 件ごとに結果を確認し、想定外ならそこで止まるように書きます（04-batch.js の `waitFor` のように）。
- **ダイアログは先に `page.on('dialog', ...)` を登録する。** 登録しないと「登録しますか？」が自動でキャンセルされ、何も起きないまま進んでしまいます。
- **パスワードはスクリプトに直接書かない。** 環境変数などから読み込むか、02 のように人がログインした Chrome に接続します。
- **速すぎる連続操作に注意。** サーバーに負荷をかけないよう、件数が多いときは区切って実行します。

## 次へ

→ [07_testgen](../07_testgen/README.md): テストケースの自動生成
