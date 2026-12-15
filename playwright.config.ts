import { defineConfig } from '@playwright/test';

export default defineConfig({
  // 01_basics / 02_jquery_static / 03_dynamic_dom の *.spec.ts を実行します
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

  // テスト前にサンプルページ用のサーバーを自動で起動する
  webServer: {
    command: 'node server.js',
    url: 'http://localhost:3000/01_basics/site/',
    reuseExistingServer: true,
  },
});
