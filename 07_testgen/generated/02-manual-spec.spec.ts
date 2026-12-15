import { test, expect } from '@playwright/test';
import { RegisterPage, VALID } from './register-page';

/**
 * ② 手動テスト仕様書から AI で変換したテスト
 *
 * インプット: inputs/2-manual-test-spec.csv（Excel の手動テスト仕様書を CSV にしたもの）
 *            inputs/2-screen-design.md（画面設計書。画面遷移と業務ルール）
 *            generated/register-page.ts（③ で作った Page Object。これを使うよう指示すると揃ったコードになる）
 * プロンプト: inputs/7-prompts.md の「②」
 *
 * 仕様書の 1 行 = 1 テスト。テスト名の先頭に仕様書の No を付けて、どの行のテストか追えるようにしている。
 */
test.describe('HR-010 社員登録（手動テスト仕様書より）', () => {
  let p: RegisterPage;

  test.beforeEach(async ({ page }) => {
    p = new RegisterPage(page);
    await p.open();
  });

  test('No.1 正常系: 正社員の登録', async () => {
    await p.fill({ ...VALID, empKana: 'ヤマダ　ハナコ' });
    await p.confirm();

    await p.expectConfirmView();
    await expect(p.confirmValue('社員番号')).toHaveText('200001');
    await expect(p.confirmValue('氏名')).toHaveText('山田 花子');
    await expect(p.confirmValue('部署')).toHaveText('開発部');
    await expect(p.confirmValue('雇用区分')).toHaveText('正社員');

    await p.registerButton.click();
    await expect(p.completeMessage).toHaveText('登録が完了しました。社員番号: 200001');
  });

  test('No.2 正常系: 確認画面から戻る', async () => {
    await p.fill(VALID);
    await p.confirm();
    await p.expectConfirmView();

    await p.backButton.click();

    await expect(p.heading).toHaveText('社員登録');
    await expect(p.empNo).toHaveValue(VALID.empNo);
    await expect(p.empName).toHaveValue(VALID.empName);
    await expect(p.dept).toHaveValue('02');
  });

  test('No.3 入力チェック: 社員番号 未入力', async () => {
    await p.fill({ ...VALID, empNo: '' });
    await p.confirm();
    await expect(p.errors).toHaveText(['社員番号は必須です。']);
  });

  test('No.4 入力チェック: 社員番号 桁数', async () => {
    await p.fill({ ...VALID, empNo: '12345' });
    await p.confirm();
    await expect(p.errors).toHaveText(['社員番号は半角数字6桁で入力してください。']);
  });

  test('No.5 入力チェック: 社員番号 重複', async () => {
    // 前提条件「社員番号100001が登録済み」はサンプル画面に最初から入っている。
    // 実環境では、テスト用データの準備（DB への投入など）が別に必要になる。
    await p.fill({ ...VALID, empNo: '100001' });
    await p.confirm();
    await expect(p.errors).toHaveText(['その社員番号は既に登録されています。']);
  });

  test('No.6 入力チェック: 生年月日 存在しない日付', async () => {
    await p.fill({ ...VALID, birthDate: '1990/02/30' });
    await p.confirm();
    await expect(p.errors).toHaveText(['生年月日はyyyy/MM/dd形式の正しい日付で入力してください。']);
  });

  test('No.7 入力チェック: 複数エラー', async () => {
    await p.confirm();
    await expect(p.errors).toHaveText([
      '社員番号は必須です。',
      '氏名は必須です。',
      '生年月日は必須です。',
      '部署は必須です。',
    ]);
  });

  test('No.8 画面表示: クリア', async () => {
    await p.fill(VALID);
    await p.clearButton.click();
    for (const input of [p.empNo, p.empName, p.empKana, p.birthDate]) {
      await expect(input).toHaveValue('');
    }
    await expect(p.dept).toHaveValue('');
  });
});
