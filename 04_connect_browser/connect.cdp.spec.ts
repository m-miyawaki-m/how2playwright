import { test, expect } from './cdp-fixture';

/**
 * パターン 2・3: デバッグモードで起動済みの Chrome に接続して使う
 *
 * 事前に Chrome を --remote-debugging-port=9222 付きで起動しておく（README 参照）。
 * 人がログインまで済ませた画面に、テストが「割り込んで」操作できる。
 *
 * 1 つの Chrome・1 つのタブを共有するので、テストは順番に 1 つずつ実行する。
 *   npm run test:04:connect   （--workers=1 で実行される）
 */
test.describe.configure({ mode: 'serial' });

// 接続したタブには playwright.config.ts の baseURL が効かないので、完全な URL を書く
const TARGET_URL = process.env.TARGET_URL ?? 'http://localhost:3000/01_basics/site/';

test('パターン 2: 起動済みの Chrome に接続して URL を開く', async ({ cdpPage }) => {
  // 今の画面を確認してから
  console.log('接続前に開いていた URL:', cdpPage.url());

  await cdpPage.goto(TARGET_URL);

  await expect(cdpPage).toHaveURL(TARGET_URL);
  await expect(cdpPage.getByRole('heading').first()).toBeVisible();
});

test('パターン 3: 接続した画面をそのまま操作する（goto しない）', async ({ cdpPage }) => {
  // 人が開いておいた画面（またはパターン 2 で開いた画面）を、そのまま使う。
  // 目的の画面でなければ、ここで止めて分かりやすく失敗させる
  await expect(cdpPage, '対象の画面を開いた状態で実行してください').toHaveURL(/01_basics\/site/);

  // 以降は 01〜03 と同じ書き方で操作・確認できる
  await cdpPage.getByLabel('ユーザー名').fill('taro');
  await cdpPage.getByLabel('パスワード').fill('secret');
  await cdpPage.getByRole('button', { name: 'ログイン' }).click();

  await expect(cdpPage.getByRole('status')).toHaveText('ようこそ、taro さん（閲覧者）');
});
