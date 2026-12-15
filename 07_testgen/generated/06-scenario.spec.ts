import { test, expect } from '@playwright/test';
import { RegisterPage, type Employee } from './register-page';

/**
 * ⑥ 操作ログ・業務マニュアルから作った業務シナリオのテスト
 *
 * インプット: inputs/6-access-log.txt（WebLogic のアクセスログ）
 *            inputs/6-business-manual.md（業務マニュアル）
 * プロンプト: inputs/7-prompts.md の「⑥」
 *
 * ログから分かったこと（README の「2-6」に集計表）
 * - 登録は「確認 → 登録」だけでなく「確認 → 戻る → 確認 → 登録」の流れが実際に使われている
 * - 1 回の作業で何人も続けて登録している（続けて登録する）
 * - 確認でエラーになって直す操作が多い（confirm が続く）
 * マニュアルから分かったこと
 * - 契約社員・派遣は契約終了日を入れる。メールと内線は空のまま登録することが多い
 * - よくある誤り: 社員番号を全角で入力する
 */
const NEW_HIRES: Employee[] = [
  { empNo: '201201', empName: '伊藤 さくら', birthDate: '2003/05/20', dept: '営業部', empType: '正社員' },
  { empNo: '201202', empName: '渡辺 健', birthDate: '1998/11/03', dept: '開発部', empType: '契約社員', contractEnd: '2027/11/30' },
  { empNo: '201203', empName: '中村 葵', birthDate: '1995/07/14', dept: '総務部', empType: '派遣', contractEnd: '2027/05/31' },
];

test('毎月 1 日の入社手続き: 3 人を続けて登録する（途中で 1 回戻って直す）', async ({ page }) => {
  const p = new RegisterPage(page);
  await p.open();

  for (const [i, e] of NEW_HIRES.entries()) {
    await test.step(`${i + 1} 人目: ${e.empName}`, async () => {
      // 2 人目は、確認画面で誤りに気付いて「戻る」で直す（ログの back の流れ）
      if (i === 1) {
        await p.fill({ ...e, empName: '渡部 健' });
        await p.confirm();
        await p.expectConfirmView();
        await p.backButton.click();
      }
      await p.fill(e);
      await p.confirm();
      await p.expectConfirmView();
      await expect(p.confirmValue('氏名')).toHaveText(e.empName);
      await p.registerButton.click();
      await expect(p.completeMessage).toHaveText(`登録が完了しました。社員番号: ${e.empNo}`);
      await p.frame.getByRole('link', { name: '続けて登録する' }).click();
      await expect(p.heading).toHaveText('社員登録');
    });
  }
});

test('よくある誤り: 社員番号を全角で入力 → エラー → 半角で直して登録できる', async ({ page }) => {
  const p = new RegisterPage(page);
  await p.open();

  await p.fill({ ...NEW_HIRES[0], empNo: '２０１２０１' });
  await p.confirm();
  await expect(p.errors).toHaveText(['社員番号は半角数字6桁で入力してください。']);

  await p.fill({ empNo: '201201' });
  await p.confirm();
  await p.expectConfirmView();
});
