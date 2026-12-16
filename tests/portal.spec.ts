import { test, expect } from '@playwright/test';

// ポータル: ヘッダー ＋ 左 iframe（メニュー）＋ 右 iframe（業務画面）
test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('ヘッダーにページ名とログインユーザーが出る', async ({ page }) => {
  await expect(page).toHaveTitle(/ポータル/);
  await expect(page.locator('#page-name')).toHaveText('ポータル');
  // 送ったヘッダーの値（既定 taro）が表示される
  await expect(page.locator('#login-user-name')).toHaveText(process.env.AUTH_HEADER_VALUE || 'taro');
  await expect(page.frameLocator('#content-frame').getByRole('heading', { name: 'ようこそ' })).toBeVisible();
});

test('業務ボタンで選択肢が開き、別の業務を押すと閉じる', async ({ page }) => {
  const menu = page.frameLocator('#menu-frame');
  const order = menu.getByRole('button', { name: '受注管理' });
  const system = menu.getByRole('button', { name: 'システム' });

  await expect(menu.getByRole('link', { name: '受注検索' })).toBeHidden();
  await order.click();
  await expect(order).toHaveAttribute('aria-expanded', 'true');
  await expect(menu.getByRole('link', { name: '受注検索' })).toBeVisible();

  await system.click();
  await expect(order).toHaveAttribute('aria-expanded', 'false');
  await expect(menu.getByRole('link', { name: '受注検索' })).toBeHidden();
  await expect(menu.getByRole('link', { name: 'ヘッダー確認' })).toBeVisible();
});

test('左メニューから受注検索へ遷移し、ポータルへ戻れる', async ({ page }) => {
  const menu = page.frameLocator('#menu-frame');
  await menu.getByRole('button', { name: '受注管理' }).click();
  await menu.getByRole('link', { name: '受注検索' }).click();

  // メニューのリンクは target="_top" なので、ページ全体が遷移する
  await expect(page).toHaveURL(/\/order\.html\?screen=search/);
  await expect(page.locator('#page-name')).toHaveText('受注管理');
  await expect(page.frameLocator('#content-frame').getByRole('heading', { name: '受注検索' })).toBeVisible();

  await page.frameLocator('#menu-frame').getByRole('link', { name: 'ポータルへ戻る' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('#page-name')).toHaveText('ポータル');
});
