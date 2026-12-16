// ③ のインプット作り: 画面のアクセシビリティ スナップショット（役割と名前の木構造）を YAML で保存する。
// HTML 全体より短く、AI に渡しやすい。06_library と同じく、ライブラリとして Playwright を使う。
//
//   TARGET_URL=http://appserver:7001/hr/ npm run gen:07:snapshot   … inputs/3-aria-snapshot.yml を作る
//
// 画面が iframe の中に無いときは FRAME= を空にする（例: FRAME='iframe[name="main"]'）。
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const TARGET_URL = process.env.TARGET_URL;
if (!TARGET_URL) {
  console.error('TARGET_URL に対象の画面の URL を指定してください（例: TARGET_URL=http://appserver:7001/myapp/）');
  process.exit(1);
}
const FRAME = process.env.FRAME ?? 'iframe[name="main"]';

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: !!process.env.HEADLESS });
  try {
    const page = await browser.newPage();
    await page.goto(TARGET_URL);
    const root = FRAME ? page.frameLocator(FRAME).locator('body') : page.locator('body');
    const yaml = await root.ariaSnapshot();
    const out = path.join(__dirname, '..', 'inputs', '3-aria-snapshot.yml');
    fs.writeFileSync(out, yaml + '\n');
    console.log(yaml);
    console.log(`\n→ ${out}`);
  } finally {
    await browser.close();
  }
})();
