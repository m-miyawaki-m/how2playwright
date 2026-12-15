import { test, expect } from '@playwright/test';

/**
 * 01_basics: Playwright の 3 つの基本
 *   1. page.goto()  … ページを開く
 *   2. locator      … 操作したい要素を探す
 *   3. expect()     … 期待どおりか確認する（条件を満たすまで自動でリトライする）
 */

test.describe('1. goto: ページを開く', () => {
  test('ページを開いてタイトルと URL を確認する', async ({ page }) => {
    // baseURL（playwright.config.ts）からの相対パスで書ける
    await page.goto('/01_basics/site/');

    await expect(page).toHaveTitle(/01 基礎/);
    await expect(page).toHaveURL(/01_basics\/site/);
  });

  test('リンクをクリックして別ページへ移動する', async ({ page }) => {
    await page.goto('/01_basics/site/');

    await page.getByRole('link', { name: 'このサイトについて' }).click();

    await expect(page).toHaveURL(/about\.html$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('このサイトについて');
  });
});

test.describe('2. locator: 要素を探す', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/01_basics/site/');
  });

  test('おすすめの探し方: getByRole / getByLabel / getByText', async ({ page }) => {
    // 役割（role）＋名前 で探す。画面の見た目に近く、HTML 構造の変更に強い
    await expect(page.getByRole('heading', { name: 'ログインフォーム' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'ログイン' })).toBeEnabled();

    // <label> と結び付いた入力欄
    await expect(page.getByLabel('ユーザー名')).toBeEmpty();

    // 表示テキスト
    await expect(page.getByText('みかん')).toBeVisible();

    // placeholder
    await expect(page.getByPlaceholder('例: taro')).toBeVisible();
  });

  test('CSS セレクターや data-testid でも探せる', async ({ page }) => {
    // CSS セレクター（既存の jQuery コードと同じ書き方ができる）
    await expect(page.locator('#products .product')).toHaveCount(3);

    // data-testid 属性
    await expect(page.getByTestId('login-result')).toBeEmpty();
  });

  test('locator を絞り込む: filter / nth / first / last', async ({ page }) => {
    const products = page.locator('.product');

    await expect(products.first()).toContainText('りんご');
    await expect(products.nth(1)).toContainText('みかん');
    await expect(products.last()).toContainText('ぶどう');

    // 「ぶどう」を含む行の中の価格
    const grape = products.filter({ hasText: 'ぶどう' });
    await expect(grape.locator('.price')).toHaveText('300円');
  });
});

test.describe('3. 操作と expect: 入力して結果を確認する', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/01_basics/site/');
  });

  test('フォームに入力してログインする', async ({ page }) => {
    await page.getByLabel('ユーザー名').fill('taro');
    await page.getByLabel('パスワード').fill('secret');
    await page.getByLabel('ログイン状態を保持する').check();
    await page.getByLabel('権限').selectOption('editor');

    // 入力値の確認
    await expect(page.getByLabel('ユーザー名')).toHaveValue('taro');
    await expect(page.getByLabel('ログイン状態を保持する')).toBeChecked();

    await page.getByRole('button', { name: 'ログイン' }).click();

    await expect(page.getByRole('status')).toHaveText('ようこそ、taro さん（編集者）');
    await expect(page.getByRole('status')).toHaveClass('message');
  });

  test('未入力のときはエラーになる', async ({ page }) => {
    await page.getByRole('button', { name: 'ログイン' }).click();

    await expect(page.getByTestId('login-result')).toHaveText('ユーザー名とパスワードを入力してください');
    await expect(page.getByTestId('login-result')).toHaveClass('error');
  });

  test('値を取り出して普通の assert をする（自動リトライなし）', async ({ page }) => {
    // textContent() などで値を取り出すと「その瞬間の値」になる。
    // 画面が変化しうる場合は、上のように expect(locator).toHaveText() を使う方が安全。
    const prices = await page.locator('.price').allTextContents();
    expect(prices).toEqual(['120円', '80円', '300円']);
  });
});
