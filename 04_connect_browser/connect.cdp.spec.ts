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
const TARGET_URL = process.env.TARGET_URL;

test('パターン 2: 起動済みの Chrome に接続して URL を開く', async ({ cdpPage }) => {
  test.skip(!TARGET_URL, 'TARGET_URL で開く URL を指定してください');

  // 今の画面を確認してから
  console.log('接続前に開いていた URL:', cdpPage.url());

  await cdpPage.goto(TARGET_URL!);

  await expect(cdpPage.getByRole('heading').first()).toBeVisible();
});

test('パターン 3: 接続した画面をそのまま操作する（goto しない）', async ({ cdpPage }) => {
  // 人が開いておいた画面（またはパターン 2 で開いた画面）を、そのまま使う。
  // 目的の画面でなければ、ここで止めて分かりやすく失敗させる（URL の一部は実際の画面に合わせて変える）
  const expected = process.env.EXPECTED_URL_PART;
  if (expected) {
    await expect(cdpPage, '対象の画面を開いた状態で実行してください').toHaveURL(new RegExp(expected));
  }

  // 以降は普通のテストと同じ書き方で操作・確認できる。ここでは画面の見出しを読むだけ
  // （ログインなどの操作例は README を参照）
  const headings = await cdpPage.getByRole('heading').allTextContents();
  console.log('画面のタイトル:', await cdpPage.title());
  console.log('見出し:', headings);
  expect(headings.length).toBeGreaterThan(0);
});
