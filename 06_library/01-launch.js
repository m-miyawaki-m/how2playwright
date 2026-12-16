// 01: Chrome を起動して画面を操作する（Selenium の new ChromeDriver() に相当）
//   TARGET_URL に対象の画面の URL を指定して:  node 06_library/01-launch.js
const { chromium } = require('@playwright/test'); // @playwright/test に含まれるブラウザ操作の部分だけを使う

const URL = process.env.TARGET_URL;
if (!URL) {
  console.error('TARGET_URL に対象の画面の URL を指定してください（例: TARGET_URL=http://appserver:7001/myapp/）');
  process.exit(1);
}

(async () => {
  // インストール済みの Chrome を画面付きで起動する
  const browser = await chromium.launch({
    channel: process.env.PW_CHANNEL || 'chrome', // Edge なら 'msedge'
    headless: !!process.env.HEADLESS,            // 画面を出さないなら HEADLESS=1
  });
  try {
    const page = await browser.newPage();
    await page.goto(URL);

    // 探して操作する。要素が出て押せるようになるまで自動で待つ
    await page.getByLabel('ユーザー名').fill('taro');
    await page.getByLabel('パスワード').fill('secret');
    await page.getByLabel('権限').selectOption('admin');
    await page.getByRole('button', { name: 'ログイン' }).click();

    // 結果の文字が出るまで待ってから読む
    const result = page.getByRole('status');
    await result.filter({ hasText: 'ようこそ' }).waitFor();
    console.log('結果:', await result.textContent());

    await page.screenshot({ path: '06_library/output/01-launch.png' });
    console.log('スクリーンショットを 06_library/output/01-launch.png に保存しました');
  } finally {
    await browser.close(); // Playwright が起動したブラウザなので閉じる
  }
})();
