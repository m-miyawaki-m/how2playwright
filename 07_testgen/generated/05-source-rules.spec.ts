import { test, expect } from '@playwright/test';
import { RegisterPage, VALID } from './register-page';

/**
 * ⑤ サーバー側のソースから洗い出したテスト
 *
 * インプット: inputs/5-source/
 *   struts-config.xml          … 画面遷移（input / confirm / complete）
 *   validation.xml             … 項目ごとの入力チェック
 *   RegisterAction.java        … validation.xml では書けない業務ルール
 *   ApplicationResources_ja.properties … エラー文言（期待値）
 * プロンプト: inputs/7-prompts.md の「⑤」
 *
 * 設計書（inputs/2-screen-design.md）や手動テスト仕様書に無かった「契約終了日」のルールが
 * RegisterAction.java から見つかったので、そのテストを足している。
 * ※ ソースから作ったテストは「今の実装どおり」であることしか確かめられない。
 *    実装が仕様として正しいかは、業務の担当者に確認してから採用する。
 */
test.describe('RegisterAction#validateBusiness（ソースから洗い出したルール）', () => {
  let p: RegisterPage;

  test.beforeEach(async ({ page }) => {
    p = new RegisterPage(page);
    await p.open();
  });

  for (const type of ['契約社員', '派遣'] as const) {
    test(`${type}: 契約終了日が空ならエラー`, async () => {
      await p.fill({ ...VALID, empType: type, contractEnd: '' });
      await p.confirm();
      await expect(p.errors).toHaveText(['契約終了日は必須です。']);
    });

    test(`${type}: 契約終了日が存在しない日付ならエラー`, async () => {
      await p.fill({ ...VALID, empType: type, contractEnd: '2027/02/30' });
      await p.confirm();
      await expect(p.errors).toHaveText(['契約終了日はyyyy/MM/dd形式の正しい日付で入力してください。']);
    });
  }

  test('正社員: 契約終了日は空でもエラーにならない', async () => {
    await p.fill({ ...VALID, empType: '正社員', contractEnd: '' });
    await p.confirm();
    await p.expectConfirmView();
  });

  test('正社員: 契約終了日に何か入っていても無視される（確認画面に出ない）', async () => {
    // ソースを読むと empType が 1 のときは contractEnd をチェックしない。仕様として正しいか要確認の観点。
    await p.fill({ ...VALID, empType: '正社員', contractEnd: 'でたらめ' });
    await p.confirm();
    await p.expectConfirmView();
    await expect(p.confirmValue('契約終了日')).toHaveText('');
  });

  test('struts-config.xml の forward: 入力 → 確認 → 完了', async () => {
    await p.fill(VALID);
    await p.confirm();
    await expect(p.heading).toHaveText('社員登録（確認）');
    await p.registerButton.click();
    await expect(p.heading).toHaveText('社員登録（完了）');
  });
});
