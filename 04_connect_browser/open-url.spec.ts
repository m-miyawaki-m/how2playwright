import { test, expect } from '@playwright/test';

/**
 * パターン 1: URL を開くだけ
 *
 * Playwright が Chrome を新しく起動し、指定した URL を開く。
 * 毎回まっさらなブラウザ（Cookie もログイン状態も無し）で始まる。
 *
 * 開く URL は環境変数 TARGET_URL（無ければ BASE_URL）で指定する。
 *   例（WebLogic 上のアプリ）: TARGET_URL=http://appserver:7001/myapp/ npm run test:04
 */
const TARGET_URL = process.env.TARGET_URL ?? process.env.BASE_URL;

test('URL を開いて、画面が表示されたことを確認する', async ({ page }) => {
  test.skip(!TARGET_URL, 'TARGET_URL か BASE_URL で開く URL を指定してください');

  await page.goto(TARGET_URL!);

  // 画面の見出しが出ていれば「開けた」と判断する（実際の画面に合わせて変える）
  await expect(page.getByRole('heading').first()).toBeVisible();
});
