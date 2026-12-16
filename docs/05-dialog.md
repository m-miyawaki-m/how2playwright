# 05 ダイアログ

**概要:** HTML で作った「自作のダイアログ」は普通の要素なので、locator で探して `toBeVisible` / `toBeHidden` で確認します。`alert()`・`confirm()`・`prompt()` などブラウザの「ネイティブのダイアログ」は要素ではないので、`page.on('dialog')` で受けます。

## 自作のダイアログ（div を表示・非表示するもの）

```ts
const dialog = frame.getByRole('dialog', { name: '確認' });  // role="dialog" と見出しで探す

await frame.getByRole('button', { name: '更新' }).click();
await expect(dialog).toBeVisible();
await expect(dialog).toContainText('この内容で更新しますか？');

await dialog.getByRole('button', { name: 'OK' }).click();    // ダイアログの中で探す
await expect(dialog).toBeHidden();
```

- `hidden` 属性・`display: none`・`aria-hidden` で隠されたものは `toBeHidden()` で確認できます。
- `role="dialog"` が無いダイアログは `locator('#confirm-dialog')` のように id で探します。
- 画面に同じ名前のボタン（「OK」など）が複数あるときは、上のように **ダイアログの中で探す** と 1 つに決まります。
- Esc で閉じる動きは `await page.keyboard.press('Escape')` で確かめます。

## ネイティブのダイアログ（alert / confirm / prompt / beforeunload）

何も書かないと Playwright が **自動で閉じます（confirm はキャンセル扱い）**。OK を押したいときは、**ダイアログが出る操作の前に** 受け方を登録します。

```ts
// 1 回だけ OK
page.once('dialog', (dialog) => dialog.accept());
await page.getByRole('button', { name: '削除' }).click();

// 文言を確かめてから OK
page.once('dialog', async (dialog) => {
  expect(dialog.type()).toBe('confirm');
  expect(dialog.message()).toBe('削除しますか？');
  await dialog.accept();
});

// キャンセル
page.once('dialog', (dialog) => dialog.dismiss());

// prompt に入力して OK
page.once('dialog', (dialog) => dialog.accept('入力する文字'));

// 出たことを待って受け取る（操作と同時に始める）
const [dialog] = await Promise.all([
  page.waitForEvent('dialog'),
  page.getByRole('button', { name: '削除' }).click(),
]);
```

- iframe の中で出た `confirm()` も `page` に届きます。
- 毎回 OK にしたいなら `page.on('dialog', (d) => d.accept())`（`on` は外すまで続く）。

## 新しいウィンドウ・タブ（window.open / target="_blank"）

```ts
const popupPromise = page.waitForEvent('popup');        // 操作の前に待ち受け
await page.getByRole('link', { name: '印刷プレビュー' }).click();
const popup = await popupPromise;
await expect(popup.getByRole('heading')).toBeVisible();
await popup.close();
```

## ファイルのダウンロード

```ts
const downloadPromise = page.waitForEvent('download');
await page.getByRole('button', { name: 'CSV 出力' }).click();
const download = await downloadPromise;
await download.saveAs('output/' + download.suggestedFilename());
```
