import { test, expect } from '@playwright/test';

/**
 * 02_jquery_static: HTML は最初から存在し、jQuery がクラスや表示を切り替えるページ
 *
 * ポイント
 *   - jQuery の $('#id') と同じ CSS セレクターが page.locator('#id') で使える
 *   - slideToggle / fadeIn などのアニメーションも、expect が自動で待ってくれる
 *   - jQuery 自体の状態は page.evaluate() で直接のぞける
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/02_jquery_static/site/');
});

test('jQuery が読み込まれていることを確認する', async ({ page }) => {
  // page.evaluate の中はブラウザで実行される（window.jQuery が見える）
  const version = await page.evaluate(() => (window as any).jQuery?.fn.jquery);
  expect(version).toMatch(/^3\./);
});

test('タブ: クリックでパネルが切り替わる', async ({ page }) => {
  const news = page.locator('#panel-news');
  const faq = page.locator('#panel-faq');

  await expect(news).toBeVisible();
  await expect(faq).toBeHidden();

  await page.getByRole('tab', { name: 'よくある質問' }).click();

  await expect(faq).toBeVisible();
  await expect(faq).toContainText('無料です');
  await expect(news).toBeHidden();
  // クラスの付け替えも確認できる（正規表現で部分一致）
  await expect(page.getByRole('tab', { name: 'よくある質問' })).toHaveClass(/active/);
});

test('アコーディオン: slideToggle のアニメーション完了を自動で待つ', async ({ page }) => {
  const header = page.locator('.accordion-header');
  const body = page.locator('.accordion-body');

  await expect(body).toBeHidden();

  await header.click();

  // アニメーション（400ms）が終わるまで expect がリトライしてくれるので、
  // page.waitForTimeout(500) のような固定待ちは不要
  await expect(body).toBeVisible();
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  await expect(header).toHaveText('詳細を閉じる');

  await header.click();
  await expect(body).toBeHidden();
  await expect(header).toHaveText('詳細を表示');
});

test('入力イベント: 文字数カウンターが更新される', async ({ page }) => {
  // fill() は input イベントを発火するので、jQuery の .on('input') が反応する
  await page.getByLabel('本文').fill('こんにちは');
  await expect(page.locator('#counter')).toHaveText('5 / 100');
});

test('入力チェック: 不正なメールアドレスはエラー表示', async ({ page }) => {
  await page.getByLabel('メールアドレス').fill('not-an-email');
  await page.getByRole('button', { name: '送信' }).click();

  await expect(page.locator('#email')).toHaveClass(/invalid/);
  await expect(page.locator('#email-error')).toHaveText('メールアドレスの形式が正しくありません');
  await expect(page.getByRole('alert')).toBeHidden();
});

test('送信成功: fadeIn で表示されるメッセージを確認する', async ({ page }) => {
  await page.getByLabel('メールアドレス').fill('taro@example.com');
  await page.getByLabel('本文').fill('質問があります');
  await page.getByRole('button', { name: '送信' }).click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveText('送信しました。ありがとうございます。');
  await expect(page.getByRole('button', { name: '送信' })).toBeDisabled();
  await expect(page.locator('#email')).not.toHaveClass(/invalid/);
});
