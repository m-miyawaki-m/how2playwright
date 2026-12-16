import { test, expect } from '@playwright/test';

// 受注管理: 検索 → 一覧 → 詳細（すべて右 iframe の中で切り替わる）
test.beforeEach(async ({ page }) => {
  await page.goto('/order.html?screen=search');
});

test('キーワードと区分で検索し、一覧に絞り込まれた結果が出る', async ({ page }) => {
  const frame = page.frameLocator('#content-frame');

  await frame.getByLabel('キーワード').fill('アオバ');
  await frame.getByLabel('区分').selectOption('software'); // value で選ぶ（表示名なら { label: 'ソフトウェア' }）
  await frame.getByRole('button', { name: '検索' }).click();

  await expect(frame.getByRole('heading', { name: '受注一覧' })).toBeVisible();
  await expect(frame.locator('#condition-text')).toHaveText('キーワード「アオバ」 / 区分：ソフトウェア');
  await expect(frame.locator('#result-count')).toHaveText('1 件');

  const rows = frame.locator('#result-body tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first().locator('.code')).toHaveText('ORD-2026-014');
});

test('該当なしのときはメッセージが出て、表は隠れる', async ({ page }) => {
  const frame = page.frameLocator('#content-frame');

  await frame.getByLabel('キーワード').fill('存在しない顧客');
  await frame.getByLabel('キーワード').press('Enter'); // Enter でもフォームを送信できる

  await expect(frame.locator('#result-count')).toHaveText('0 件');
  await expect(frame.getByText('該当するデータがありません。')).toBeVisible();
  await expect(frame.getByRole('table', { name: '検索結果' })).toBeHidden();
});

test('クリアで入力とプルダウンが空に戻る', async ({ page }) => {
  const frame = page.frameLocator('#content-frame');

  await frame.getByLabel('キーワード').fill('北斗');
  await frame.getByLabel('区分').selectOption({ label: 'ハードウェア' });
  await frame.getByLabel('ステータス').selectOption({ label: 'キャンセル' });
  await frame.getByRole('button', { name: 'クリア' }).click();

  await expect(frame.getByLabel('キーワード')).toHaveValue('');
  await expect(frame.getByLabel('区分')).toHaveValue('');
  await expect(frame.getByLabel('ステータス')).toHaveValue('');
  await expect(frame.getByLabel('キーワード')).toBeFocused();
});

test('一覧の行を文字で絞り込んで詳細を開き、条件を引き継いで戻れる', async ({ page }) => {
  const frame = page.frameLocator('#content-frame');

  await frame.getByLabel('キーワード').fill('さくら');
  await frame.getByRole('button', { name: '検索' }).click();
  await expect(frame.locator('#result-count')).toHaveText('3 件');

  // 同じ「詳細」ボタンが並ぶので、行を中の文字で決めてから押す
  const row = frame.getByRole('row').filter({ hasText: 'ORD-2026-009' });
  await row.getByRole('button', { name: /の詳細$/ }).click();

  await expect(frame.getByRole('heading', { name: '受注詳細' })).toBeVisible();
  await expect(frame.locator('#detail-code')).toHaveText('ORD-2026-009');
  await expect(frame.locator('#detail-customer')).toHaveText('さくら電機株式会社');
  await expect(frame.getByLabel('ステータス')).toHaveValue('in_progress');

  await frame.getByRole('button', { name: '一覧へ戻る' }).click();
  await expect(frame.locator('#result-count')).toHaveText('3 件');

  await frame.getByRole('button', { name: '検索条件に戻る' }).click();
  await expect(frame.getByLabel('キーワード')).toHaveValue('さくら');
});

test('一覧の値をまとめて取り出して確認する', async ({ page }) => {
  await page.goto('/order.html?screen=list');
  const frame = page.frameLocator('#content-frame');

  // allTextContents() は待たないので、先に件数の表示を待つ
  await expect(frame.locator('#result-count')).toHaveText('16 件');
  const codes = await frame.locator('#result-body .code').allTextContents();
  expect(codes).toHaveLength(16);
  expect(codes[0]).toBe('ORD-2026-001');
});
