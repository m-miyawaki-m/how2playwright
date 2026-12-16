# 09 座標で操作する（最後の手段）

**概要:** `page.mouse` と `page.keyboard` を使うと、要素を探さずに画面上の座標（x, y）をクリックし、そのまま文字を打てます。canvas に描かれた画面や、どうしても locator で探せない部品のための**最後の手段**です。座標は**ページ全体（ブラウザの表示領域の左上）が基準**で、iframe の中でも同じです。画面の大きさが変わるとずれるので、viewport を固定して使います。

## 書き方

```ts
import { test, expect } from '@playwright/test';

// 座標がずれないよう、画面の大きさを固定する（このファイルの全テストに効く）
test.use({ viewport: { width: 1280, height: 720 } });

test('座標でクリックして入力する', async ({ page }) => {
  await page.goto('/order.html?screen=search');
  const frame = page.frameLocator('#content-frame');
  await expect(frame.locator('#keyword')).toBeVisible();   // 画面が出るまで待つ（座標操作は待たない）

  await page.mouse.click(508, 127);                         // キーワード欄をクリック（フォーカスが移る）
  await page.keyboard.type('アオバ');                       // フォーカスのある欄に入力
  await page.keyboard.press('Enter');                       // Enter で検索

  await expect(frame.locator('#result-count')).toHaveText('3 件');
});
```

sample-jquery の受注検索（viewport 1280×720）で、この座標で動くことを確認しています。

### マウス

| やりたいこと | 書き方 |
| --- | --- |
| クリック | `await page.mouse.click(x, y);` |
| ダブルクリック | `await page.mouse.dblclick(x, y);` |
| 右クリック | `await page.mouse.click(x, y, { button: 'right' });` |
| 押したまま動かす（ドラッグ） | `await page.mouse.move(x1, y1); await page.mouse.down(); await page.mouse.move(x2, y2, { steps: 10 }); await page.mouse.up();` |
| ホイール | `await page.mouse.wheel(0, 300);`（下へ 300px） |
| 要素の中の位置をクリック | `await page.locator('#content-frame').click({ position: { x: 288, y: 75 } });`（**その要素の左上**が基準） |

### キーボード（フォーカスのある場所に打つ）

| やりたいこと | 書き方 |
| --- | --- |
| 文字を打つ | `await page.keyboard.type('アオバ');` |
| キーを押す | `await page.keyboard.press('Enter');`（`Tab`、`Escape`、`ArrowDown` なども） |
| 全選択して打ち直す | `await page.keyboard.press('Control+A'); await page.keyboard.type('さくら');` |
| 押したまま | `await page.keyboard.down('Shift'); …; await page.keyboard.up('Shift');` |

### 待ち

座標の操作は、locator の操作と違って**要素が表示されるのを待ちません**。何も無い場所をクリックしてもエラーにならず、そのまま進みます。

| 方法 | 書き方 | 使いどころ |
| --- | --- | --- |
| 要素・状態を待つ（推奨） | `await expect(frame.locator('#keyword')).toBeVisible();` | 画面が出たことを確かめてから座標で操作する |
| 通信を待つ | `await page.waitForResponse('**/api/items**');` | 一覧の読み込みなど |
| 固定時間待つ（最後の手段） | `await page.waitForTimeout(500);` | 待つ目印が何も無いときだけ。遅い PC で足りずに失敗しやすい |

## 座標の調べ方

### 1. Playwright で要素の位置を出す（いちばん確実）

一度だけ locator で探せる状態にして、`boundingBox()` で位置と大きさを出します。iframe の中の要素でも**ページ全体基準**の値が返ります。

```ts
const box = await page.frameLocator('#content-frame').locator('#keyword').boundingBox();
console.log(box); // { x: 358, y: 112, width: 300, height: 30 }

// 真ん中をクリックするなら
await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2); // (508, 127)
```

出た数字をテストに書き写せば、以後は locator なしで座標だけで操作できます。

### 2. クリックした位置を表示する

テストの中で、クリックした場所の座標をコンソールに出します。`page.pause()` で止めて、画面を手でクリックすると座標が出ます。

```ts
page.on('console', (m) => console.log(m.text()));
await page.evaluate(() => {
  document.addEventListener('click', (e) => console.log(`x=${e.clientX}, y=${e.clientY}`), true);
});
await page.pause();
```

- **iframe の上をクリックしても出ません**（クリックは iframe の中の文書に届くため）。iframe の中は 1. か 3. で調べます。

### 3. Chrome の開発者ツールで調べる

1. 要素を右クリック →「検証」。Elements で選ばれた状態にする。
2. Console で `$0.getBoundingClientRect()` を実行すると、その要素の x・y・width・height が出ます。
3. 要素が iframe の中なら、2. の値は**枠の左上が基準**です。Console 左上のプルダウンを `top` に戻し、`document.querySelector('#content-frame').getBoundingClientRect()` で枠の位置を出して足します。

   例: 枠 (220, 52) ＋ 枠の中のキーワード欄 (138, 60) → ページ全体で (358, 112)

   枠に枠線（border）や余白があるとその分ずれるので、最後に 1. の方法で確かめます。

- 開発者ツールを開くと表示領域が狭くなるので、**テストと同じ大きさ（1280×720 など）の画面で調べた値**を使います。ずれるときは 1. の方法で確かめます。

### 4. スクリーンショットで調べる

```ts
await page.screenshot({ path: 'screen.png' }); // viewport と同じ大きさの画像
```

画像をペイントなどで開き、マウスを当てた位置のピクセル座標がそのまま使えます（Windows の表示倍率が 100% 以外でも、この画像は viewport の大きさで保存されます）。

## 注意点

- **最後の手段:** 画面のレイアウトが少し変わるだけで別の場所を押します。しかも失敗せずに進むので、気づきにくいテストになります。locator（[02](./02-locator.md)）で探せるなら、そちらを使います。
- **viewport を固定する:** `test.use({ viewport: … })` か config の `use.viewport` で大きさを決めます。調べたときと実行するときの大きさが違うとずれます。
- **スクロール:** 座標は「今見えている範囲」が基準です。画面の外の要素は、`page.mouse.wheel()` などで見える位置に動かしてから押します。
- **操作の後は locator で確認する:** 押した結果は `expect(locator)` で確かめ、座標がずれていたら失敗するようにします。
