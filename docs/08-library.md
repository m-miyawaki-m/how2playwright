# 08 ライブラリとして使う（Selenium のように）

**概要:** テストランナーを使わず、普通の Node.js スクリプトからブラウザを操作できます。「起動 → 操作 → 読み取り → 終了」を自分で書く形で、一括入力・データ取得・定型操作など、テストではない作業に向いています。locator・自動待機・iframe の扱いはテストと同じです。

## 基本の形

```js
// node script.js で実行する
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: false });
  try {
    const context = await browser.newContext({
      baseURL: 'http://127.0.0.1:3000',
      extraHTTPHeaders: { 'X-Auth-User': 'taro' },   // ModHeader の代わり
    });
    const page = await context.newPage();
    await page.goto('/order.html?screen=search');

    const frame = page.frameLocator('#content-frame');
    await frame.getByLabel('キーワード').fill('さくら');
    await frame.getByRole('button', { name: '検索' }).click();

    // 読み取りは待たないので、先に表示を待つ
    await frame.locator('#result-body tr').first().waitFor();
    const data = [];
    for (const row of await frame.locator('#result-body tr').all()) {
      data.push(await row.locator('td').allTextContents());
    }
    console.table(data);
  } finally {
    await browser.close();   // 途中で失敗しても必ず閉じる
  }
})();
```

起動済みの Chrome を使うなら `chromium.connectOverCDP('http://localhost:9222')` → `browser.contexts()[0].pages()[0]`（[07](./07-connect-browser.md)）。

## テストとの違い

| | テスト（`npx playwright test`） | ライブラリ（`node script.js`） |
| --- | --- | --- |
| ブラウザの用意と後始末 | 自動（`page` を受け取る） | 自分で `launch()` / `close()` |
| 確認 | `expect()` が待って判定 | 値を読んで自分で判断（`if` など） |
| 失敗したとき | 結果一覧に出て次のテストへ | 例外で止まる（`try` / `finally`） |
| 並列・レポート・リトライ | あり | なし |
| 向いている用途 | 正しく動くかの確認 | 作業の自動化、データ取得 |

## Selenium との対応

| やりたいこと | Selenium（Java の例） | Playwright |
| --- | --- | --- |
| 起動 | `new ChromeDriver()` | `chromium.launch({ channel: 'chrome' })` → `newPage()` |
| 起動済みに接続 | `debuggerAddress` オプション | `chromium.connectOverCDP('http://localhost:9222')` |
| URL を開く | `driver.get(url)` | `page.goto(url)` |
| 要素を探す | `findElement(By.id("x"))` | `page.locator('#x')` |
| 複数の要素 | `findElements(...)` | `locator.all()`、`locator.count()` |
| 入力 | `clear()` + `sendKeys("abc")` | `fill('abc')` |
| キー入力 | `sendKeys(Keys.ENTER)` | `press('Enter')` |
| プルダウン | `new Select(el).selectByValue("x")` | `selectOption('x')` |
| 文字・値を読む | `getText()`、`getAttribute("value")` | `textContent()`、`inputValue()` |
| 表示を待つ | `WebDriverWait` + `ExpectedConditions` | 操作なら不要。明示するなら `waitFor()` |
| iframe | `switchTo().frame("x")` | `page.frameLocator('#x')`（戻す操作は不要） |
| alert / confirm | `switchTo().alert().accept()` | `page.on('dialog', d => d.accept())`（**先に登録**） |
| 新しいタブ | `getWindowHandles()` + `switchTo().window()` | `context.waitForEvent('page')` |
| JavaScript 実行 | `executeScript(...)` | `page.evaluate(() => ...)` |
| スクリーンショット | `getScreenshotAs(...)` | `page.screenshot({ path: 'x.png' })` |
| 終了 | `driver.quit()` | `browser.close()` |

主な違い: 待ち処理をほとんど書かない／locator は使うたびに探し直すので `StaleElementReferenceException` が起きにくい／chromedriver が不要（インストール済みの Chrome を直接使う）。

## 業務画面で使うときの注意

- 一括入力は少ない件数で試してから。1 件ごとに結果を確かめ、想定外ならそこで止めます。
- `confirm()` に OK したいなら、操作の前に `page.on('dialog', ...)` を登録します（しないと自動でキャンセル）。
- パスワードはスクリプトに書かず、環境変数から読むか、人がログインした Chrome に接続します。
