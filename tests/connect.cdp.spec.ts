import { test, expect, BASE_URL } from './cdp-fixture';

/**
 * デバッグモードで起動済みの Chrome に接続して使う（npm run test:connect）
 *
 * 事前に Chrome を --remote-debugging-port=9222 付きで起動しておく（docs/07-connect-browser.md）。
 * 1 つの Chrome・1 つのタブを共有するので、テストは順番に 1 つずつ実行する。
 */
test.describe.configure({ mode: 'serial' });

test('起動済みの Chrome でポータルを開く', async ({ cdpPage }) => {
  console.log('接続前に開いていた URL:', cdpPage.url());

  // baseURL が効かないので、完全な URL を書く
  await cdpPage.goto(BASE_URL + '/');
  await expect(cdpPage.locator('#page-name')).toHaveText('ポータル');
});

test('今開いている画面をそのまま操作する（goto しない）', async ({ cdpPage }) => {
  // 前のテスト（または人）が開いた画面の続きから始まるので、まず今の画面を確かめる
  await expect(cdpPage.locator('#menu-frame'), 'sample-jquery の画面を開いた状態で実行してください').toBeVisible();

  const menu = cdpPage.frameLocator('#menu-frame');
  await menu.getByRole('button', { name: '受注管理' }).click();
  await menu.getByRole('link', { name: '受注一覧（全件）' }).click();
  await expect(cdpPage.frameLocator('#content-frame').locator('#result-count')).toHaveText(/\d+ 件/);
});
