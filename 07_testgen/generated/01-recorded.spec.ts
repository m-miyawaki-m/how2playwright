import { test, expect } from '@playwright/test';

/**
 * ① 操作記録（codegen）から作ったテスト
 *
 * インプット: 動いている画面と、人が 1 回操作すること
 *   npx playwright codegen --channel chrome http://appserver:7001/hr/
 *
 * codegen がそのまま出したコード（README の「1-1」に全文）を、次の 3 点だけ直したもの。
 *   1. locator('input[name="empNo"]') のように name 属性へ置き換えた（codegen は位置や長い CSS を出すことがある）
 *   2. 確認したい点に expect を足した（codegen は操作しか記録しない）
 *   3. テスト名を業務の言葉にした
 */
test('正社員を 1 人登録できる（codegen で記録）', async ({ page }) => {
  await page.goto('./') // BASE_URL（例: http://appserver:7001/hr/）を開く;
  const frame = page.frameLocator('iframe[name="main"]');

  await frame.locator('input[name="empNo"]').fill('200101');
  await frame.locator('input[name="empName"]').fill('佐藤 一郎');
  await frame.locator('input[name="birthDate"]').fill('1985/10/10');
  await frame.locator('select[name="deptCd"]').selectOption('01');
  await frame.getByRole('button', { name: '確認' }).click();

  // ここから下は人が足した確認
  await expect(frame.getByRole('heading', { level: 2 })).toHaveText('社員登録（確認）');
  await frame.getByRole('button', { name: '登録' }).click();
  await expect(frame.locator('#complete-message')).toHaveText('登録が完了しました。社員番号: 200101');
});
