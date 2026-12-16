import { expect, type FrameLocator, type Page } from '@playwright/test';

/**
 * ③ 画面の HTML から生成した Page Object（社員登録 HR-010）
 *
 * インプット: inputs/3-register.html（JSP が出力した HTML）と inputs/3-aria-snapshot.yml
 * AI へのプロンプト: inputs/7-prompts.md の「③」
 *
 * 生成のルール
 * - label が無い入力欄は name 属性で探す（class="txt-01" のような見た目用クラスは使わない）
 * - ボタンは getByRole('button', { name }) で探す
 * - 画面は iframe[name="main"] の中にあるので、すべて frameLocator を起点にする
 */
export type Employee = {
  empNo: string;
  empName: string;
  empKana?: string;
  birthDate: string;
  dept: '' | '営業部' | '開発部' | '総務部';
  empType?: '正社員' | '契約社員' | '派遣';
  contractEnd?: string;
  mail?: string;
  extNo?: string;
};

export class RegisterPage {
  readonly frame: FrameLocator;

  constructor(readonly page: Page) {
    this.frame = page.frameLocator('iframe[name="main"]');
  }

  // --- 入力画面 ---
  get empNo() { return this.frame.locator('input[name="empNo"]'); }
  get empName() { return this.frame.locator('input[name="empName"]'); }
  get empKana() { return this.frame.locator('input[name="empKana"]'); }
  get birthDate() { return this.frame.locator('input[name="birthDate"]'); }
  get dept() { return this.frame.locator('select[name="deptCd"]'); }
  empType(label: '正社員' | '契約社員' | '派遣') { return this.frame.getByLabel(label, { exact: true }); }
  get contractEnd() { return this.frame.locator('input[name="contractEnd"]'); }
  get mail() { return this.frame.locator('input[name="mail"]'); }
  get extNo() { return this.frame.locator('input[name="extNo"]'); }
  get confirmButton() { return this.frame.getByRole('button', { name: '確認' }); }
  get clearButton() { return this.frame.getByRole('button', { name: 'クリア' }); }
  get errors() { return this.frame.locator('#errors li'); }

  // --- 確認画面 ---
  get backButton() { return this.frame.getByRole('button', { name: '戻る' }); }
  get registerButton() { return this.frame.getByRole('button', { name: '登録' }); }
  /** 確認画面の表で、見出し（th）に対応する値（td） */
  confirmValue(label: string) {
    // 値が空の行は th が「列見出し」と判定されることがあるので、ここは role ではなく表の構造で探す
    return this.frame.locator('#confirm-table tr').filter({ has: this.page.locator(`th:text-is("${label}")`) }).locator('td');
  }

  // --- 完了画面 ---
  get completeMessage() { return this.frame.locator('#complete-message'); }
  get heading() { return this.frame.getByRole('heading', { level: 2 }); }

  async open() {
    await this.page.goto('./') // BASE_URL（例: http://appserver:7001/hr/）を開く;
    await expect(this.heading).toHaveText('社員登録');
  }

  /** 入力画面に入力する（undefined の項目は触らない） */
  async fill(e: Partial<Employee>) {
    if (e.empNo !== undefined) await this.empNo.fill(e.empNo);
    if (e.empName !== undefined) await this.empName.fill(e.empName);
    if (e.empKana !== undefined) await this.empKana.fill(e.empKana);
    if (e.birthDate !== undefined) await this.birthDate.fill(e.birthDate);
    if (e.dept !== undefined) await this.dept.selectOption({ label: e.dept || '選択してください' });
    if (e.empType !== undefined) await this.empType(e.empType).check();
    if (e.contractEnd !== undefined) await this.contractEnd.fill(e.contractEnd);
    if (e.mail !== undefined) await this.mail.fill(e.mail);
    if (e.extNo !== undefined) await this.extNo.fill(e.extNo);
  }

  async confirm() {
    await this.confirmButton.click();
  }

  /** 確認画面まで進んだことを確かめる */
  async expectConfirmView() {
    await expect(this.heading).toHaveText('社員登録（確認）');
    await expect(this.errors).toHaveCount(0);
  }
}

/** エラーにならない入力の基本形。テストではこれを元に 1 項目だけ変える */
export const VALID: Employee = {
  empNo: '200001',
  empName: '山田 花子',
  empKana: 'ヤマダ　ハナコ',
  birthDate: '1990/04/01',
  dept: '開発部',
  empType: '正社員',
};
