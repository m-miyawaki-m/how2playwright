import { test, expect } from '@playwright/test';
import { RegisterPage, VALID, type Employee } from './register-page';
import { pairwiseCases } from '../tools/gen-cases.js';

/**
 * ④ 組み合わせのテスト（ペアワイズ法）
 *
 * インプット: inputs/4-pairwise-factors.csv（因子と水準の表）
 * 全組み合わせ 72 通りのところ、どの 2 因子の組み合わせも 1 回は通る 9 ケースで済ませる。
 *
 * 制約: 契約社員・派遣のときは契約終了日が必要（⑤ のソースで分かったルール）。
 * このように「組み合わせによって入力が変わる」点は、生成の前に人が決めておく必要がある。
 */
const DATA = {
  フリガナ: 'サトウ　ジロウ',
  メールアドレス: 'sato@example.com',
  内線番号: '1234',
};

for (const c of pairwiseCases().cases) {
  test(`${c.id} ${c['雇用区分']} / ${c['部署']} / フリガナ${c['フリガナ']} / メール${c['メールアドレス']} / 内線${c['内線番号']}`, async ({ page }) => {
    const p = new RegisterPage(page);
    await p.open();

    const e: Employee = {
      ...VALID,
      empType: c['雇用区分'] as Employee['empType'],
      dept: c['部署'] as Employee['dept'],
      empKana: c['フリガナ'] === 'あり' ? DATA.フリガナ : '',
      mail: c['メールアドレス'] === 'あり' ? DATA.メールアドレス : '',
      extNo: c['内線番号'] === 'あり' ? DATA.内線番号 : '',
      contractEnd: c['雇用区分'] === '正社員' ? '' : '2027/03/31',
    };
    await p.fill(e);
    await p.confirm();

    await p.expectConfirmView();
    await expect(p.confirmValue('雇用区分')).toHaveText(e.empType!);
    await expect(p.confirmValue('部署')).toHaveText(e.dept);
    await expect(p.confirmValue('フリガナ')).toHaveText(e.empKana!);
    await expect(p.confirmValue('メールアドレス')).toHaveText(e.mail!);
    await expect(p.confirmValue('内線番号')).toHaveText(e.extNo!);
    await expect(p.confirmValue('契約終了日')).toHaveText(e.contractEnd!);
  });
}
