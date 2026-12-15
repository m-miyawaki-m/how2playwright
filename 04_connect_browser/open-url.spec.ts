import { test, expect } from '@playwright/test';

/**
 * パターン 1: URL を開くだけ
 *
 * Playwright が Chrome を新しく起動し、指定した URL を開く。
 * 01〜03 と同じ普通のテスト。毎回まっさらなブラウザ（Cookie もログイン状態も無し）で始まる。
 *
 * 開く URL は環境変数 TARGET_URL で変えられる。
 *   例（WebLogic 上のアプリ）: TARGET_URL=http://appserver:7001/myapp/ npm run test:04
 */
const TARGET_URL = process.env.TARGET_URL ?? 'http://localhost:3000/01_basics/site/';

test('URL を開いて、画面が表示されたことを確認する', async ({ page }) => {
  await page.goto(TARGET_URL);

  await expect(page).toHaveURL(TARGET_URL);
  // 画面の見出しが出ていれば「開けた」と判断する（実際の画面に合わせて変える）
  await expect(page.getByRole('heading').first()).toBeVisible();
});
