import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  // 01_basics / 02_jquery_static / 03_dynamic_dom の *.spec.ts を実行します
  testDir: '.',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    // page.goto('/02_jquery_static/site/') のように相対パスで書けるようにする
    baseURL: 'http://localhost:3000',
    // 失敗したテストだけトレースを残す（npx playwright show-trace で再生できる）
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  // テスト前にサンプルページ用のサーバーを自動で起動する
  webServer: {
    command: 'node server.js',
    url: 'http://localhost:3000/01_basics/site/',
    reuseExistingServer: !process.env.CI,
  },
});
