---
name: playwright-testgen
description: 画面項目定義（項目名と id・ラベルなどの指定方法）とイベント定義（入力・選択・クリック・確認の手順）から Playwright のテスト（spec.ts）を作る。「画面定義からテストを作って」「イベント定義を spec にして」などと頼まれたときに使う。
---

# 画面定義から Playwright のテストを作る

## 入力

1. **画面項目定義**（例: `testgen/examples/order/screen-items.md`）: 画面ごとの URL・枠（iframe）・目印と、項目名 → 指定方法 → id・画面の文字 → 種類の表
2. **イベント定義**（例: `testgen/examples/order/events.md`）: テストケースごとの手順表（No・画面・操作・対象・値）
3. **対応表** `testgen/operations.md`: 操作 → コードの置き換え表。**必ず最初に読む**

どちらかの定義が渡されていなければ、ファイルの場所を聞く。空の記入用テンプレートは `testgen/templates/`。

## 手順

1. `testgen/operations.md`、画面項目定義、イベント定義を読む。
2. 突き合わせる。次のものは推測で埋めず、一覧にしておく:
   - イベント定義の「画面」「対象」が画面項目定義に無い
   - 「確認」の値が書かれていない、操作が対応表に無い
3. spec を書く。出力先は `tests/generated/<イベント定義のファイル名から決めた名前>.spec.ts`（例: `examples/order/events.md` → `tests/generated/order.spec.ts`）。
   - 先頭に `import { test, expect } from '@playwright/test';` と、生成元の 2 ファイルのパスをコメントで書く
   - テストケース 1 つにつき `test('TCxx テストケース名', async ({ page }) => { ... })`
   - テストの最初に、使う枠ごとに `const content = page.frameLocator('#content-frame');` のように定義する（変数名は iframe の id から `-frame` を除いたもの。枠「なし」の画面は `page` を使う）
   - 要素は項目定義の「指定方法」（id / ラベル / 表の行 / 表示名 / 文字）に従い、対応表の「要素の指定方法」のコードで探す
   - 手順 1 行ごとに `// No. 画面: 手順` のコメントと、対応表のコードを書く。値は定義の文字をそのまま使う（「（空）」は `''`）
   - 「スクショ」の行は対応表のとおり `page.screenshot` と `test.info().attach` の 2 行にする（名前は `No を 2 桁-画面名`）。最後の 1 枚は config が撮るので足さない
   - 2. で見つかった不足は `// TODO: ...` として該当の手順の位置に残す
   - 認証ヘッダーや BASE_URL は `playwright.config.ts` が持っているので、spec には書かない
4. 動かす。対象のアプリが起動していれば `npx playwright test tests/generated/<名前>.spec.ts` を実行する。
   - 失敗したら、エラーの locator と画面項目定義を見比べる。定義の誤りが疑われるときは spec を勝手に直さず、どの項目がどう違うかを報告する
5. 報告する: 作ったファイル、テストケースの数、実行結果、エビデンスの場所（`playwright-report/index.html`、`test-results/`）、TODO の一覧（定義に足すべきもの）。

## 守ること

- 対応表に無い書き方（`waitForTimeout`、`force: true` など）を持ち込まない。指定方法を勝手に変えない（id がある項目をラベルで書く、などはしない）
- 共通化（Page Object・ヘルパー関数）はしない。定義の 1 行がコードの 1〜2 行に対応している状態を保つ
- 画面項目定義・イベント定義のファイルは書き換えない
