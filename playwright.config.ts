import { defineConfig } from '@playwright/test';

// テスト対象のアプリ（WebLogic 上の業務画面など）は、このリポジトリには含めません。
// 実行時に環境変数で URL を指定します。
//   PowerShell: $env:BASE_URL = "http://appserver:7001/myapp/"; npm test
//   bash      : BASE_URL=http://appserver:7001/myapp/ npm test

// 01〜03・05・07 の spec は、以前のサンプル画面向けに書いた「書き方の見本」です。
// 対象の画面が無いので npm test では実行しません（実際の画面に合わせて書き換えてから使う）。
const EXAMPLES = [
  '**/01_basics/**',
  '**/02_jquery_static/**',
  '**/03_dynamic_dom/**',
  '**/05_locator/**',
  '**/07_testgen/generated/**',
];

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  reporter: 'list',

  use: {
    // PC にインストール済みの Google Chrome を使う（npx playwright install は不要）
    // Microsoft Edge を使う場合は 'msedge' に変更する
    channel: 'chrome',
    // page.goto('menu') のように、BASE_URL からの相対パスで書けるようにする
    baseURL: process.env.BASE_URL,
  },

  projects: [
    // 通常のテスト: Playwright が Chrome を起動する（npm test）
    { name: 'default', testIgnore: ['**/*.cdp.spec.ts', ...EXAMPLES] },
    // 04: デバッグモードで起動済みの Chrome に接続するテスト（npm run test:04:connect）
    { name: 'cdp', testMatch: '**/*.cdp.spec.ts' },
  ],
});
