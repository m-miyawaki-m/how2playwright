import { test, expect } from '@playwright/test';
import { RegisterPage, VALID, type Employee } from './register-page';
// ④ 項目定義・メッセージ定義からケースを作るスクリプト（AI ではなく、決まった規則で作る）
import { boundaryCases } from '../tools/gen-cases.js';

/**
 * ④ 境界値・同値クラスのテスト（データ駆動）
 *
 * インプット: inputs/4-field-definition.csv（項目定義: 型・必須・桁数）
 *            inputs/4-messages.csv（メッセージ定義: 期待するエラー文言）
 * ケースの一覧: npm run gen:07 で表示できる
 *
 * 項目定義を 1 行直すと、ケースも自動で増減する。テストのコードは 1 つだけ。
 */
const FIELD_TO_KEY: Record<string, keyof Employee> = {
  empNo: 'empNo', empName: 'empName', empKana: 'empKana', birthDate: 'birthDate',
  mail: 'mail', extNo: 'extNo',
};
const DEPT_BY_CODE: Record<string, Employee['dept']> = { '': '', '01': '営業部', '02': '開発部', '03': '総務部' };

for (const c of boundaryCases()) {
  test(`${c.id} ${c.title}`, async ({ page }) => {
    const p = new RegisterPage(page);
    await p.open();

    const input: Employee = c.field === 'deptCd'
      ? { ...VALID, dept: DEPT_BY_CODE[c.value] }
      : { ...VALID, [FIELD_TO_KEY[c.field]]: c.value };
    await p.fill(input);
    await p.confirm();

    if (c.expected === null) {
      await p.expectConfirmView();
    } else {
      await expect(p.errors).toHaveText([c.expected]);
    }
  });
}
