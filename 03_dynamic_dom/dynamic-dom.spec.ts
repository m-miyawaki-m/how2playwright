import { test, expect } from '@playwright/test';

/**
 * 03_dynamic_dom: 要素を JavaScript で後から作るページ
 *
 * ポイント
 *   - locator は「探し方」を表すだけなので、要素がまだ無くても作ってよい
 *   - click() などの操作と expect() は、要素が現れるまで自動で待つ（自動待機）
 *   - 明示的に待ちたいときは locator.waitFor() / page.waitForResponse() を使う
 *   - page.route() で API の応答を差し替えると、エラー時の画面もテストできる
 *   - page.waitForTimeout() の固定待ちは、遅いうえに不安定なので使わない
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/03_dynamic_dom/site/');
});

test.describe('1. API から取得して作られる一覧', () => {
  test('自動待機: 表が作られるまで expect が待ってくれる', async ({ page }) => {
    // この時点では #product-table はまだ存在しない
    await expect(page.locator('#product-table')).toHaveCount(0);

    await page.getByRole('button', { name: '商品を読み込む' }).click();

    // 「読み込み中」→ 表 の順に変化する。どちらも出現/消滅を自動で待つ
    await expect(page.getByText('読み込み中...')).toBeVisible();
    await expect(page.locator('.product-row')).toHaveCount(5);
    await expect(page.getByText('読み込み中...')).toBeHidden();

    await expect(page.locator('#product-total')).toHaveText('全 5 件');
    // 行を名前で絞り込んで、中のセルを確認する
    const mouse = page.getByRole('row', { name: /マウス/ });
    await expect(mouse.getByRole('cell').nth(1)).toHaveText('2,500円');
  });

  test('locator.waitFor(): 要素の出現を明示的に待ってから値を取り出す', async ({ page }) => {
    await page.getByRole('button', { name: '商品を読み込む' }).click();

    // allTextContents() は自動で待たないので、先に waitFor で出現を待つ
    await page.locator('#product-table').waitFor({ state: 'visible' });
    const names = await page.locator('.product-row td:first-child').allTextContents();

    expect(names).toEqual(['ノートパソコン', 'マウス', 'キーボード', 'モニター', 'USB ケーブル']);
  });

  test('page.waitForResponse(): API の応答を待って中身も確認する', async ({ page }) => {
    // クリック「前」に待ち受けを始めておくのがコツ（後だと取り逃がすことがある）
    const responsePromise = page.waitForResponse('**/api/products.json');
    await page.getByRole('button', { name: '商品を読み込む' }).click();
    const response = await responsePromise;

    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json).toHaveLength(5);

    await expect(page.locator('.product-row')).toHaveCount(json.length);
  });

  test('page.route(): API をモックしてデータを差し替える', async ({ page }) => {
    await page.route('**/api/products.json', (route) =>
      route.fulfill({ json: [{ id: 99, name: 'テスト商品', price: 1 }] }),
    );

    await page.getByRole('button', { name: '商品を読み込む' }).click();

    await expect(page.locator('.product-row')).toHaveCount(1);
    await expect(page.locator('.product-row')).toContainText('テスト商品');
  });

  test('page.route(): API エラー時の表示を確認する', async ({ page }) => {
    await page.route('**/api/products.json', (route) => route.fulfill({ status: 500 }));

    await page.getByRole('button', { name: '商品を読み込む' }).click();

    await expect(page.getByRole('alert')).toHaveText('商品の取得に失敗しました');
    await expect(page.locator('#product-table')).toHaveCount(0);
  });
});

test.describe('2. ボタンで追加・削除される要素', () => {
  test('TODO を追加すると li が作られ、件数が変わる', async ({ page }) => {
    const input = page.getByLabel('やること');
    const addButton = page.getByRole('button', { name: '追加' });
    const items = page.locator('#todo-list li');

    await input.fill('牛乳を買う');
    await addButton.click();
    await input.fill('メールを返す');
    await addButton.click();

    await expect(items).toHaveCount(2);
    // 配列で渡すと、順番どおりのテキストかまとめて確認できる
    await expect(items).toHaveText(['牛乳を買う削除', 'メールを返す削除']);
    await expect(page.locator('#todo-count')).toHaveText('2 件');
    await expect(input).toBeEmpty();
  });

  test('後から作られたチェックボックスと削除ボタンを操作する', async ({ page }) => {
    await page.getByLabel('やること').fill('掃除する');
    await page.getByRole('button', { name: '追加' }).click();

    // filter で「掃除する」の行に絞ってから、その中の要素を操作する
    const row = page.locator('#todo-list li').filter({ hasText: '掃除する' });

    await row.getByRole('checkbox').check();
    await expect(row).toHaveClass(/done/);

    await row.getByRole('button', { name: '削除' }).click();

    // fadeOut(300) → remove() の完了を待つ。state: 'detached' は DOM から消えるまで待つ
    await row.waitFor({ state: 'detached' });
    await expect(page.locator('#todo-count')).toHaveText('0 件');
  });

  test('空のまま追加しても何も作られない', async ({ page }) => {
    await page.getByRole('button', { name: '追加' }).click();
    await expect(page.locator('#todo-list li')).toHaveCount(0);
  });
});

test.describe('3. クリックで作られるモーダル', () => {
  test('モーダルを開いて閉じる', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: '利用規約' });
    await expect(dialog).toHaveCount(0);

    await page.getByRole('button', { name: '利用規約を表示' }).click();

    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('自由に使って構いません');

    await dialog.getByRole('button', { name: '同意して閉じる' }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('page.waitForFunction(): ブラウザ側の条件を待つ', async ({ page }) => {
    await page.getByRole('button', { name: '利用規約を表示' }).click();

    // fadeIn(200) のアニメーションが終わるまで待つ（jQuery の :animated を利用）
    await page.waitForFunction(() => (window as any).jQuery('.modal-backdrop:animated').length === 0);
    const opacity = await page.locator('.modal-backdrop').evaluate((el) => getComputedStyle(el).opacity);
    expect(opacity).toBe('1');
  });
});
