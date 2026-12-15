// ③ のインプット作り: 画面のアクセシビリティ スナップショット（役割と名前の木構造）を YAML で保存する。
// HTML 全体より短く、AI に渡しやすい。06_library と同じく、ライブラリとして Playwright を使う。
//
//   npm run serve                 … 別のターミナルで
//   npm run gen:07:snapshot       … inputs/3-aria-snapshot.yml を作る
//
// 実際のアプリでは TARGET_URL と FRAME を指定する（例: FRAME='iframe[name="main"]'）。
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const TARGET_URL = process.env.TARGET_URL || 'http://localhost:3000/07_testgen/site/';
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
