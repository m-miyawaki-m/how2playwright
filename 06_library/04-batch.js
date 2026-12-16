// 04: 同じ画面に、データを 1 件ずつ続けて入力する（業務画面への一括登録など）
//   TARGET_URL に対象の画面の URL を指定して:  node 06_library/04-batch.js
const { chromium } = require('@playwright/test');

const URL = process.env.TARGET_URL;
if (!URL) {
  console.error('TARGET_URL に対象の画面の URL を指定してください（例: TARGET_URL=http://appserver:7001/myapp/）');
  process.exit(1);
}
const items = ['見積書を送る', '請求書を確認する', '会議室を予約する'];

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: !!process.env.HEADLESS });
  try {
    const page = await browser.newPage();

    // confirm() などのダイアログは、何もしないと自動で「キャンセル」される。
    // 業務画面の「登録しますか？」に OK したいときは、先にこう書いておく
    page.on('dialog', (dialog) => {
      console.log('ダイアログ:', dialog.message());
      dialog.accept();
    });

    await page.goto(URL);
    const list = page.locator('#todo-list li');

    for (const [i, item] of items.entries()) {
      await page.getByLabel('やること').fill(item);
      await page.getByRole('button', { name: '追加' }).click();
      // 1 件増えたことを確認してから次へ（失敗したらそこで止める）
      await list.nth(i).waitFor();
      console.log(`${i + 1} 件目を登録: ${item}`);
    }
    console.log('画面の件数:', await page.locator('#todo-count').textContent());
  } finally {
    await browser.close();
  }
})();
