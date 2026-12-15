import { defineConfig } from '@playwright/test';

export default defineConfig({
  // 01_basics 〜 04_connect_browser の *.spec.ts を実行します
  testDir: '.',
  testMatch: '**/*.spec.ts',
  reporter: 'list',

  use: {
    // PC にインストール済みの Google Chrome を使う（npx playwright install は不要）
    // Microsoft Edge を使う場合は 'msedge' に変更する
    channel: 'chrome',
    // page.goto('/02_jquery_static/site/') のように相対パスで書けるようにする
    baseURL: 'http://localhost:3000',
  },

  projects: [
    // 通常のテスト: Playwright が Chrome を起動する（npm test）
    { name: 'default', testIgnore: '**/*.cdp.spec.ts' },
    // 04: デバッグモードで起動済みの Chrome に接続するテスト（npm run test:04:connect）
    { name: 'cdp', testMatch: '**/*.cdp.spec.ts' },
  ],

  // テスト前にサンプルページ用のサーバーを自動で起動する
  webServer: {
    command: 'node server.js',
    url: 'http://localhost:3000/01_basics/site/',
    reuseExistingServer: true,
  },
});
