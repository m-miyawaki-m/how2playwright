import { test, expect } from '@playwright/test';

// 生成元: testgen/examples/order/screen-items.md（画面項目定義）
//         testgen/examples/order/events.md（イベント定義）

test('TC01 キーワードと区分で検索すると、一覧が絞り込まれる', async ({ page }) => {
  const content = page.frameLocator('#content-frame');

  // 1. 受注検索: 開く
  await page.goto('/order.html?screen=search');
  // 2. 受注検索: キーワード に「アオバ」を入力
  await content.getByLabel('キーワード', { exact: true }).fill('アオバ');
  // 3. 受注検索: 区分 で「ソフトウェア」を選択
  await content.getByLabel('区分', { exact: true }).selectOption({ label: 'ソフトウェア' });
  // 4. 受注検索: 検索 をクリック
  await content.getByRole('button', { name: '検索', exact: true }).click();
  // 5. 受注一覧: 遷移を確認
  await expect(content.locator('#screen-title')).toHaveText('受注一覧');
  // 6. 受注一覧: 件数 が「1 件」
  await expect(content.locator('#result-count')).toHaveText('1 件');
  // 7. 受注一覧: 一覧 が 1 行
  await expect(content.locator('#result-body tr')).toHaveCount(1);
});

test('TC02 クリアで入力とプルダウンが初期状態に戻る', async ({ page }) => {
  const content = page.frameLocator('#content-frame');

  // 1. 受注検索: 開く
  await page.goto('/order.html?screen=search');
  // 2. 受注検索: キーワード に「北斗」を入力
  await content.getByLabel('キーワード', { exact: true }).fill('北斗');
  // 3. 受注検索: 区分 で「ハードウェア」を選択
  await content.getByLabel('区分', { exact: true }).selectOption({ label: 'ハードウェア' });
  // 4. 受注検索: クリア をクリック
  await content.getByRole('button', { name: 'クリア', exact: true }).click();
  // 5. 受注検索: キーワード が空
  await expect(content.getByLabel('キーワード', { exact: true })).toHaveValue('');
  // 6. 受注検索: 区分 が「すべて」
  await expect(content.getByLabel('区分', { exact: true }).locator('option:checked')).toHaveText('すべて');
  // 7. 受注検索: キーワード にフォーカスがある
  await expect(content.getByLabel('キーワード', { exact: true })).toBeFocused();
});

test('TC03 検索結果の行から詳細を開き、一覧へ戻れる', async ({ page }) => {
  const content = page.frameLocator('#content-frame');

  // 1. 受注検索: 開く
  await page.goto('/order.html?screen=search');
  // 2. 受注検索: キーワード に「さくら」を入力
  await content.getByLabel('キーワード', { exact: true }).fill('さくら');
  // 3. 受注検索: 検索 をクリック
  await content.getByRole('button', { name: '検索', exact: true }).click();
  // 4. 受注一覧: 件数 が「3 件」
  await expect(content.locator('#result-count')).toHaveText('3 件');
  // 5. 受注一覧: スクショ
  await page.screenshot({ path: test.info().outputPath('05-受注一覧.png') });
  await test.info().attach('05-受注一覧', { path: test.info().outputPath('05-受注一覧.png') });
  // 6. 受注一覧: 「ORD-2026-009」の行の 詳細 をクリック
  await content.locator('#result-body tr').filter({ hasText: 'ORD-2026-009' }).locator('.detail-button').click();
  // 7. 受注詳細: 遷移を確認
  await expect(content.locator('#screen-title')).toHaveText('受注詳細');
  // 8. 受注詳細: 受注番号 が「ORD-2026-009」
  await expect(content.locator('#detail-code')).toHaveText('ORD-2026-009');
  // 9. 受注詳細: ステータス が「対応中」
  await expect(content.locator('#detail-status option:checked')).toHaveText('対応中');
  // 10. 受注詳細: スクショ
  await page.screenshot({ path: test.info().outputPath('10-受注詳細.png') });
  await test.info().attach('10-受注詳細', { path: test.info().outputPath('10-受注詳細.png') });
  // 11. 受注詳細: 一覧へ戻る をクリック
  await content.locator('#back-to-list-button').click();
  // 12. 受注一覧: 件数 が「3 件」
  await expect(content.locator('#result-count')).toHaveText('3 件');
});

test('TC04 メニューから一覧を開き、詳細の更新をキャンセルできる', async ({ page }) => {
  const menu = page.frameLocator('#menu-frame');
  const content = page.frameLocator('#content-frame');

  // 1. 受注メニュー: 開く
  await page.goto('/order.html');
  // 2. 受注メニュー: 受注一覧（全件） をクリック
  await menu.locator('#menu-list').click();
  // 3. 受注一覧: 遷移を確認
  await expect(content.locator('#screen-title')).toHaveText('受注一覧');
  // 4. 受注一覧: 件数 が「16 件」
  await expect(content.locator('#result-count')).toHaveText('16 件');
  // 5. 受注一覧: 「ORD-2026-016」の行の 詳細 をクリック
  await content.locator('#result-body tr').filter({ hasText: 'ORD-2026-016' }).locator('.detail-button').click();
  // 6. 受注詳細: 更新 をクリック
  await content.locator('#update-button').click();
  // 7. 受注詳細: 確認ダイアログ が表示される
  await expect(content.locator('#confirm-dialog')).toBeVisible();
  // 8. 受注詳細: ダイアログのメッセージ が「この内容で更新しますか？」
  await expect(content.locator('#confirm-dialog-message')).toHaveText('この内容で更新しますか？');
  // 9. 受注詳細: スクショ（確認ダイアログ）
  await page.screenshot({ path: test.info().outputPath('09-確認ダイアログ.png') });
  await test.info().attach('09-確認ダイアログ', { path: test.info().outputPath('09-確認ダイアログ.png') });
  // 10. 受注詳細: キャンセル をクリック
  await content.locator('#confirm-cancel-button').click();
  // 11. 受注詳細: 確認ダイアログ が閉じる
  await expect(content.locator('#confirm-dialog')).toBeHidden();
  // 12. 受注詳細: メッセージ が「更新をキャンセルしました。」
  await expect(content.locator('#message')).toHaveText('更新をキャンセルしました。');
});

test('TC05 該当するデータが無いときはメッセージが出る', async ({ page }) => {
  const content = page.frameLocator('#content-frame');

  // 1. 受注検索: 開く
  await page.goto('/order.html?screen=search');
  // 2. 受注検索: キーワード に「存在しない顧客」を入力
  await content.getByLabel('キーワード', { exact: true }).fill('存在しない顧客');
  // 3. 受注検索: 検索 をクリック
  await content.getByRole('button', { name: '検索', exact: true }).click();
  // 4. 受注一覧: 件数 が「0 件」
  await expect(content.locator('#result-count')).toHaveText('0 件');
  // 5. 受注一覧: 該当なしメッセージ が表示される
  await expect(content.getByText('該当するデータがありません。', { exact: true })).toBeVisible();
});
