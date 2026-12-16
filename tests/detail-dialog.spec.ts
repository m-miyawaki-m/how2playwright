import { test, expect } from '@playwright/test';

// 詳細画面の自作確認ダイアログ（hidden 属性で表示／非表示を切り替える）
// 更新はサーバーのメモリに残るので、ほかのテストが使わない受注（ORD-2026-016）のメモだけを変える
test.beforeEach(async ({ page }) => {
  await page.goto('/order.html?screen=list');
  const frame = page.frameLocator('#content-frame');
  await frame.getByRole('button', { name: 'ORD-2026-016 の詳細' }).click();
  await expect(frame.locator('#detail-code')).toHaveText('ORD-2026-016');
});

test('更新 → OK で更新され、再表示しても値が残っている', async ({ page }) => {
  const frame = page.frameLocator('#content-frame');
  const dialog = frame.getByRole('dialog', { name: '確認' });
  const memo = `テスト ${Date.now()}`;

  await frame.getByLabel('メモ').fill(memo);
  await frame.getByRole('button', { name: '更新' }).click();

  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('この内容で更新しますか？');
  await expect(dialog.getByRole('button', { name: 'OK' })).toBeFocused();

  // API の応答も確かめたいときは、押す前に待ち受けを始める
  const response = page.waitForResponse((r) => r.url().includes('/api/items/16') && r.request().method() === 'POST');
  await dialog.getByRole('button', { name: 'OK' }).click();
  expect((await response).ok()).toBe(true);

  await expect(dialog).toBeHidden();
  await expect(frame.getByRole('status')).toHaveText('更新しました。');

  await page.goto('/order.html?screen=list');
  await frame.getByRole('button', { name: 'ORD-2026-016 の詳細' }).click();
  await expect(frame.getByLabel('メモ')).toHaveValue(memo);
});

test('更新 → キャンセルでダイアログが閉じ、キャンセルのメッセージが出る', async ({ page }) => {
  const frame = page.frameLocator('#content-frame');
  const dialog = frame.getByRole('dialog', { name: '確認' });

  await frame.getByRole('button', { name: '更新' }).click();
  await dialog.getByRole('button', { name: 'キャンセル' }).click();

  await expect(dialog).toBeHidden();
  await expect(frame.getByRole('status')).toHaveText('更新をキャンセルしました。');
});

test('Esc キーでもキャンセルできる', async ({ page }) => {
  const frame = page.frameLocator('#content-frame');
  const dialog = frame.getByRole('dialog', { name: '確認' });

  await frame.getByRole('button', { name: '更新' }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(dialog).toBeHidden();
  await expect(frame.getByRole('status')).toHaveText('更新をキャンセルしました。');
});

test('API エラーのときはエラーメッセージが出る（page.route で応答を差し替え）', async ({ page }) => {
  const frame = page.frameLocator('#content-frame');
  await page.route('**/api/items/16', (route) =>
    route.request().method() === 'POST' ? route.fulfill({ status: 500 }) : route.continue(),
  );

  await frame.getByRole('button', { name: '更新' }).click();
  await frame.getByRole('dialog').getByRole('button', { name: 'OK' }).click();

  await expect(frame.getByRole('status')).toHaveText('更新に失敗しました（500）');
});
