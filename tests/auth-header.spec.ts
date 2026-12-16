import { test, expect } from '@playwright/test';

const HEADER_NAME = process.env.AUTH_HEADER_NAME || 'X-Auth-User';
const HEADER_VALUE = process.env.AUTH_HEADER_VALUE || 'taro';

test('サーバーが受け取ったヘッダーを「ヘッダー確認」画面で確かめる', async ({ page }) => {
  await page.goto('/system.html?screen=header-info');
  const frame = page.frameLocator('#content-frame');

  // ヘッダー名は大文字小文字を区別しないので、比較も区別しない
  await expect(frame.locator('#header-name')).toHaveText(new RegExp(`^${HEADER_NAME}$`, 'i'));
  await expect(frame.locator('#header-value')).toHaveText(HEADER_VALUE);
});

test.describe('ヘッダー無し', () => {
  // このブロックだけ config の extraHTTPHeaders を外す
  test.use({ extraHTTPHeaders: {} });

  test('403 と「ヘッダーが未設定です」画面になる', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(403);
    await expect(page.getByRole('heading', { name: '403 ヘッダーが未設定です' })).toBeVisible();
  });
});

test('テストの途中でヘッダーの値を変える（別ユーザーで開く）', async ({ browser }) => {
  // コンテキスト単位でヘッダーを指定できる。config の値は使われない
  const context = await browser.newContext({ extraHTTPHeaders: { [HEADER_NAME]: 'hanako' } });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('#login-user-name')).toHaveText('hanako');
  await context.close();
});
