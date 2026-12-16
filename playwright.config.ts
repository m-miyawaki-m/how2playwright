import { defineConfig } from '@playwright/test';

// テスト対象: sample-jquery（別プロジェクト。先に npm start で起動しておく）
// 接続先と認証ヘッダーは環境変数で変えられる。
//   BASE_URL           既定: http://127.0.0.1:3000
//   AUTH_HEADER_NAME   既定: X-Auth-User（sample-jquery 側の設定と合わせる）
//   AUTH_HEADER_VALUE  既定: taro
const AUTH_HEADER_NAME = process.env.AUTH_HEADER_NAME || 'X-Auth-User';
const AUTH_HEADER_VALUE = process.env.AUTH_HEADER_VALUE || 'taro';

export default defineConfig({
  testDir: './tests',
  // エビデンス: 結果は画面（list）と HTML レポート（playwright-report/index.html）に出す
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    // PC にインストール済みの Google Chrome を使う（npx playwright install は不要）
    channel: 'chrome',
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:3000',
    // ModHeader の代わり: すべてのリクエスト（iframe・jQuery・API も）にヘッダーを付ける
    extraHTTPHeaders: { [AUTH_HEADER_NAME]: AUTH_HEADER_VALUE },
    // エビデンス: すべてのテストの最後に画面を 1 枚撮る（test-results/<テスト名>/ と HTML レポートに入る）
    screenshot: 'on',
  },

  projects: [
    // 通常のテスト: Playwright が Chrome を起動する（npm test）
    { name: 'default', testIgnore: '**/*.cdp.spec.ts' },
    // デバッグモードで起動済みの Chrome に接続するテスト（npm run test:connect）
    { name: 'cdp', testMatch: '**/*.cdp.spec.ts' },
  ],
});
