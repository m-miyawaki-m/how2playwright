import { test as base, chromium, type Browser, type Page } from '@playwright/test';

/**
 * デバッグモードで起動済みの Chrome に接続するためのフィクスチャ
 *
 *   cdpBrowser … 起動済み Chrome への接続（ワーカーごとに 1 回だけ接続する）
 *   cdpPage    … その Chrome で開いているタブ（無ければ新しく開く）
 *
 * 接続先は環境変数 CDP_URL で変えられる（既定: http://localhost:9222）
 */
const CDP_URL = process.env.CDP_URL ?? 'http://localhost:9222';

export const test = base.extend<{ cdpPage: Page }, { cdpBrowser: Browser }>({
  cdpBrowser: [
    async ({}, use) => {
      const browser = await chromium.connectOverCDP(CDP_URL);
      await use(browser);
      // connectOverCDP で接続したブラウザの close() は「接続を切るだけ」。Chrome 本体は閉じない
      await browser.close();
    },
    { scope: 'worker' },
  ],

  cdpPage: async ({ cdpBrowser }, use) => {
    // 起動済み Chrome の既存ウィンドウ（=既定のコンテキスト）と、その最初のタブを使う
    const context = cdpBrowser.contexts()[0];
    const page = context.pages()[0] ?? (await context.newPage());
    await page.bringToFront();
    await use(page);
    // テスト後もタブは閉じない（人が続けて操作できるように残す）
  },
});

export { expect } from '@playwright/test';
