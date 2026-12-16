# how2playwright

Playwright で **汎用的なテストケース** を書く方法と、**テストケースを自動生成** する手法をまとめたサンプル集です。
基礎・jQuery の画面・JS で要素を後から作る画面の書き方から、実環境のアプリへの接続、テストケースの自動生成へと進みます。

## 構成

| フォルダ | テーマ | 学ぶこと |
| --- | --- | --- |
| [01_basics](./01_basics/README.md) | Playwright の基礎 | `page.goto` / locator / `expect` / 入力・クリック |
| [02_jquery_static](./02_jquery_static/README.md) | jQuery の静的ページ | 表示切り替え・クラス変更・アニメーションのテスト、`page.evaluate` |
| [03_dynamic_dom](./03_dynamic_dom/README.md) | JS で要素を動的生成するページ | 自動待機、`waitFor`、`waitForResponse`、`page.route` による API モック |
| [04_connect_browser](./04_connect_browser/README.md) | 実環境のアプリにつなぐ | URL を開く / 起動済み Chrome に接続（`connectOverCDP`）/ 接続した画面の操作 |
| [05_locator](./05_locator/README.md) | locator の使い方 | 概念、探し方と絞り込み、iframe・frameset、codegen / Pick locator、業務画面での使い分け |
| [06_library](./06_library/README.md) | Selenium のようにライブラリとして使う | テストランナーなしで起動・接続・操作・データ取得、Selenium との対応表 |
| [07_testgen](./07_testgen/README.md) | テストケースの自動生成 | 7 つの手法と必要なインプット（仕様書・項目定義・HTML・ソース・ログ）のサンプル、生成したテスト、AI へのプロンプト例 |

テスト対象のアプリ（WebLogic 上の業務画面など）は **このリポジトリには含めません**。実行時に URL を環境変数で指定します。
以前あった練習用の画面（各フォルダの `site/`）とサーバーは削除しました。01〜03・05 の spec と 07 の `generated/` は、その画面向けに書いた **書き方の見本** として残しており、`npm test` では実行しません。実際の画面に合わせて URL と locator を書き換えて使います。

```
NN_xxx/
├── README.md      … 解説（日本語）
└── *.spec.ts      … Playwright のテスト（01〜03・05 は見本）
```

## 準備

- Node.js 20 以上（LTS 版）
- Google Chrome（PC にインストール済みのものをそのまま使います）

```bash
npm install
```

Playwright 用のブラウザをダウンロードする `npx playwright install` は不要です。
`playwright.config.ts` の `channel: 'chrome'` で、インストール済みの Chrome を使うように設定しています。
Microsoft Edge を使う場合は `channel: 'msedge'` に書き換えてください。

依存ライブラリは `@playwright/test` の 1 つだけです。サーバーも不要で、テストは指定した URL の画面を直接開きます。

## 対象の URL を指定する

| 環境変数 | 使うところ | 例 |
| --- | --- | --- |
| `BASE_URL` | テスト（`page.goto('menu')` のような相対パスの起点） | `http://appserver:7001/myapp/` |
| `TARGET_URL` | 04 のテスト、06 のスクリプト、07 のスナップショット（開く画面そのもの） | `http://appserver:7001/myapp/login` |

```powershell
# PowerShell
$env:BASE_URL = "http://appserver:7001/myapp/"
npm test
```

```bash
# bash
BASE_URL=http://appserver:7001/myapp/ npm test
```

指定しないと、04 のテストはスキップされ、06・07 のスクリプトはメッセージを出して止まります。

## テストの実行

```bash
npm test                 # 実行対象のテストをすべて実行（今は 04 のパターン 1）
npm run test:04          # 04_connect_browser のパターン 1 だけ
npm run test:04:connect  # 04 のパターン 2・3（デバッグモードの Chrome が必要。手順は 04 の README）
npm run lib:01           # 06_library のスクリプト（lib:01〜lib:04。TARGET_URL を指定）
npm run gen:07           # 07 の項目定義から境界値のケースを作って表示（gen:07:pairwise も）
npm run gen:07:snapshot  # 07 の画面スナップショットを作る（TARGET_URL を指定）
npm run test:ui          # UI モード（1 ステップずつ画面を見ながら実行できる）
```

自分で書いたテスト（`*.spec.ts`）は、見本のフォルダ以外に置けば `npm test` の対象になります。見本のフォルダは `playwright.config.ts` の `EXAMPLES` で指定しています。

## 便利なコマンド

```bash
npx playwright codegen --channel chrome http://appserver:7001/myapp/
```

`codegen` はブラウザ操作を記録してテストコードを生成します。どの locator を使えばよいか迷ったときに便利です（詳しくは 05 と 07 の README）。

## 参考

- 公式ドキュメント（英語）: https://playwright.dev/docs/intro
- Locator: https://playwright.dev/docs/locators
- 自動待機: https://playwright.dev/docs/actionability
