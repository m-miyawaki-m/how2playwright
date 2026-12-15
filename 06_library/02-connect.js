// 02: デバッグモードで起動済みの Chrome に接続して操作する
//    （Selenium の ChromeOptions.setExperimentalOption("debuggerAddress", ...) に相当）
//   1. Chrome を --remote-debugging-port=9222 --user-data-dir=... 付きで起動（04 の README 参照）
//   2. その Chrome で対象の画面を開き、必要ならログインしておく
//   3. node 06_library/02-connect.js
const { chromium } = require('@playwright/test');

const CDP_URL = process.env.CDP_URL || 'http://localhost:9222';

(async () => {
  const browser = await chromium.connectOverCDP(CDP_URL);
  try {
    // 開いているタブの一覧（Selenium の getWindowHandles に近い）
    const pages = browser.contexts().flatMap((c) => c.pages());
    pages.forEach((p, i) => console.log(`タブ ${i}: ${p.url()}`));

    // URL で目的のタブを選ぶ。無ければ最初のタブ
    const page = pages.find((p) => p.url().includes('01_basics')) || pages[0];
    await page.bringToFront();
    console.log('操作するタブ:', page.url(), '/', await page.title());

    // 今の画面をそのまま操作する（goto しない）
    if (await page.getByLabel('ユーザー名').count()) {
      await page.getByLabel('ユーザー名').fill('hanako');
      await page.getByLabel('パスワード').fill('secret');
      await page.getByRole('button', { name: 'ログイン' }).click();
      await page.getByRole('status').filter({ hasText: 'ようこそ' }).waitFor(); // 結果が出るまで待つ
      console.log('結果:', await page.getByRole('status').textContent());
    }
  } finally {
    await browser.close(); // 接続を切るだけ。Chrome とタブは開いたまま
  }
})();
