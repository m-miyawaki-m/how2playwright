import { test, expect } from '@playwright/test';

/**
 * 05_locator: 業務画面での locator の使い方
 *
 * 対象画面（site/）は「外枠 + iframe の中に本体」「label の無い入力欄」「画像だけのボタン」
 * 「JS で後から作られる表」など、WebLogic 上の古い業務画面にありがちな形を再現している。
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/05_locator/site/');
});

test('iframe の中は frameLocator で入ってから探す', async ({ page }) => {
  // page.getByLabel('部署') と直接書いても、iframe の中は探せない
  await expect(page.getByLabel('部署')).toHaveCount(0);

  const frame = page.frameLocator('iframe[name="main"]');
  await frame.getByLabel('部署').selectOption('dev');
  await frame.getByRole('button', { name: '検索' }).click();

  await expect(frame.locator('#count')).toHaveText('2 件');
});

test('contentFrame() でも iframe に入れる（新しい書き方）', async ({ page }) => {
  const frame = page.getByTitle('業務画面').contentFrame();
  await expect(frame.getByRole('heading', { name: '社員検索' })).toBeVisible();
});

test('label の無い入力欄は name 属性などの変わりにくい属性で探す', async ({ page }) => {
  const frame = page.frameLocator('#main-frame');

  // class="txt-01" のような意味の無いクラス名より、name 属性の方が変わりにくい
  await frame.locator('input[name="empNo"]').fill('1003');
  await frame.getByRole('button', { name: '検索' }).click();

  await expect(frame.getByRole('row')).toHaveCount(2); // 見出し行 + 1 件
  await expect(frame.getByRole('cell', { name: '高橋 次郎' })).toBeVisible();
});

test('同じ文字のリンクが複数あるときは、行で絞り込んでから探す', async ({ page }) => {
  const frame = page.frameLocator('#main-frame');
  await frame.getByRole('button', { name: '検索' }).click();

  // 「詳細」リンクは 3 つある。このまま click() すると strict mode 違反でエラーになる
  await expect(frame.getByRole('link', { name: '詳細' })).toHaveCount(3);

  // 「鈴木 一郎」の行に絞ってから、その中の「詳細」を押す
  const row = frame.getByRole('row').filter({ hasText: '鈴木 一郎' });
  await row.getByRole('link', { name: '詳細' }).click();

  await expect(frame.locator('#count')).toHaveText('鈴木 一郎 さんの詳細を表示中');
});

test('表の位置で探す: nth / first / last', async ({ page }) => {
  const frame = page.frameLocator('#main-frame');
  await frame.getByRole('button', { name: '検索' }).click();

  const rows = frame.locator('#result tbody tr');
  await expect(rows).toHaveCount(3);
  await expect(rows.first().getByRole('cell').nth(1)).toHaveText('佐藤 花子');
  await expect(rows.last().getByRole('cell').nth(0)).toHaveText('1003');
});

test('画像だけのボタンは alt / title で探す', async ({ page }) => {
  // <img alt="ログアウト" title="ログアウト"> のような画像ボタン
  await page.getByAltText('ログアウト').click();
  await expect(page.locator('#logout-msg')).toHaveText('ログアウトしました');

  // title 属性でも探せる
  await expect(page.getByTitle('ログアウト')).toBeVisible();
});

test('入れ子の iframe は frameLocator をつなげる', async ({ page }) => {
  await page.getByRole('link', { name: 'お知らせ' }).click();

  const detail = page.frameLocator('#main-frame').frameLocator('#notice-detail');
  await expect(detail.locator('#msg')).toHaveText('12/20 はシステム停止日です');
});

test('frameset の frame も frameLocator で入れる', async ({ page }) => {
  await page.goto('/05_locator/site/frameset.html');

  // 左の menu フレームのリンクを押すと、右の main フレームが切り替わる
  await page.frameLocator('frame[name="menu"]').getByRole('link', { name: 'お知らせ' }).click();
  await expect(
    page.frameLocator('frame[name="main"]').getByRole('heading', { name: 'お知らせ' }),
  ).toBeVisible();
});

test('or(): 画面によって出るボタンが違うときに、どちらかを待つ', async ({ page }) => {
  const frame = page.frameLocator('#main-frame');
  const searchButton = frame.getByRole('button', { name: '検索' }).or(frame.getByRole('button', { name: '再検索' }));
  await expect(searchButton).toBeVisible();
});
