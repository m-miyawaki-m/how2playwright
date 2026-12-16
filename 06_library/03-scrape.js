// 03: 画面からデータを取り出して CSV に保存する（iframe の中の、JS で作られる表）
//   TARGET_URL に対象の画面の URL を指定して:  node 06_library/03-scrape.js
const fs = require('node:fs');
const { chromium } = require('@playwright/test');

const URL = process.env.TARGET_URL;
if (!URL) {
  console.error('TARGET_URL に対象の画面の URL を指定してください（例: TARGET_URL=http://appserver:7001/myapp/）');
  process.exit(1);
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: !!process.env.HEADLESS });
  try {
    const page = await browser.newPage();
    await page.goto(URL);

    // iframe の中に入る（Selenium の switchTo().frame() に相当。戻す操作は不要）
    const frame = page.frameLocator('iframe[name="main"]');
    await frame.getByRole('button', { name: '検索' }).click();

    // 表は JS で後から作られるので、1 行目が出るまで待つ
    const rows = frame.locator('#result tbody tr');
    await rows.first().waitFor();

    // 各行のセルの文字を配列で取り出す
    const data = [];
    for (const row of await rows.all()) {
      data.push(await row.locator('td').allTextContents());
    }
    console.table(data);

    const csv = [['社員番号', '氏名', '部署', '操作'], ...data].map((r) => r.join(',')).join('\n');
    fs.writeFileSync('06_library/output/employees.csv', '﻿' + csv); // Excel で文字化けしないよう BOM 付き
    console.log(`${data.length} 件を 06_library/output/employees.csv に保存しました`);
  } finally {
    await browser.close();
  }
})();
