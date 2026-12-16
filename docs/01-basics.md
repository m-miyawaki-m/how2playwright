# 01 基本: テストの形・操作・確認

**概要:** テストは「`page.goto()` で開く → locator で要素を探して操作する → `expect()` で確認する」の繰り返しです。`expect(locator)` は条件を満たすまで自動で待つので、固定の待ち時間は書きません。

## テストの形

```ts
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');                       // baseURL からの相対パス
});

test('テストの名前', async ({ page }) => {
  await expect(page).toHaveTitle(/ポータル/);
});

test.describe('まとまり', () => {
  test.use({ extraHTTPHeaders: {} });          // このブロックだけ設定を変える
  test('...', async ({ page }) => { /* ... */ });
});
```

- `page` はテストごとに新しく用意されるタブです（Cookie なども毎回まっさら）。
- 操作はすべて非同期なので `await` を付けます。
- 手順を区切って結果に出したいときは `await test.step('検索する', async () => { ... })`。

## 操作

| やりたいこと | 書き方 |
| --- | --- |
| 開く | `await page.goto('/order.html?screen=search')` |
| 入力（今の値は消える） | `await locator.fill('アオバ')` |
| 入力欄を空にする | `await locator.clear()` |
| キーを押す | `await locator.press('Enter')`、`await page.keyboard.press('Escape')` |
| クリック | `await locator.click()`（`dblclick()`、`click({ button: 'right' })`） |
| プルダウン（value で） | `await locator.selectOption('software')` |
| プルダウン（表示名で） | `await locator.selectOption({ label: 'ソフトウェア' })` |
| 複数選択 | `await locator.selectOption(['a', 'b'])` |
| チェックボックス・ラジオ | `await locator.check()`、`await locator.uncheck()`、`setChecked(true)` |
| マウスを乗せる | `await locator.hover()` |
| フォーカス | `await locator.focus()` |
| ファイル選択 | `await locator.setInputFiles('data.csv')` |
| 再読み込み・戻る | `await page.reload()`、`await page.goBack()` |

`fill()` は `input` イベント、`click()` は本物のクリックを起こすので、jQuery の `.on('input')` や `.on('click')` もそのまま動きます。

## 確認（expect）

```ts
// ページ
await expect(page).toHaveTitle(/受注管理/);
await expect(page).toHaveURL(/\/order\.html/);

// 要素
await expect(locator).toBeVisible();            // 表示されている
await expect(locator).toBeHidden();             // 見えない（hidden 属性・display:none・存在しない）
await expect(locator).toHaveText('1 件');        // 完全一致（正規表現も可）
await expect(locator).toContainText('件');       // 部分一致
await expect(locator).toHaveValue('アオバ');     // 入力欄・プルダウンの値
await expect(locator).toHaveAttribute('aria-expanded', 'true');
await expect(locator).toHaveClass(/active/);     // 他のクラスもあるなら正規表現
await expect(locator).toHaveCount(3);            // 当てはまる要素の数
await expect(locator).toBeEnabled();             // toBeDisabled()
await expect(locator).toBeChecked();
await expect(locator).toBeFocused();

// 否定
await expect(locator).not.toBeVisible();

// 失敗したときのメッセージを付ける
await expect(locator, '検索結果が出ていない').toBeVisible();
```

**`expect(locator)` は条件を満たすまでリトライします**（既定で最大 5 秒）。アニメーションや通信があっても、そのまま書けます。

一方、値を取り出してから比べる形は **その瞬間の値で 1 回だけ** 判定します。

```ts
const codes = await frame.locator('#result-body .code').allTextContents();  // 待たない
expect(codes).toHaveLength(16);
```

取り出す前に `expect(...).toHaveText(...)` や `waitFor()` で画面が落ち着くのを待ってください（[04 待ち方と通信](./04-waiting-network.md)）。

## 値を読む

| 読むもの | 書き方 |
| --- | --- |
| 文字 | `await locator.textContent()`、`innerText()` |
| 複数の文字 | `await locator.allTextContents()` |
| 入力値 | `await locator.inputValue()` |
| 属性 | `await locator.getAttribute('href')` |
| 数 | `await locator.count()` |
| ブラウザ内の変数 | `await page.evaluate(() => (window as any).jQuery.fn.jquery)` |
