# how2playwright

Playwright を **段階的に** 学ぶためのサンプル集です。
基礎から始めて、HTML + jQuery のページ、JavaScript で要素を後から作るページへと進みます。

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

各フォルダは次の形になっています。

```
NN_xxx/
├── README.md      … 解説（日本語）
├── site/          … テスト対象のサンプルページ（HTML）
└── *.spec.ts      … Playwright のテスト
```

## 準備

- Node.js 20.19 以上 または 22.12 以上（LTS 版。Vite 8 の要件）
- Google Chrome（PC にインストール済みのものをそのまま使います）

```bash
npm install
```

Playwright 用のブラウザをダウンロードする `npx playwright install` は不要です。
`playwright.config.ts` の `channel: 'chrome'` で、インストール済みの Chrome を使うように設定しています。
Microsoft Edge を使う場合は `channel: 'msedge'` に書き換えてください。

依存ライブラリは次の 3 つだけです。

- `@playwright/test` … テスト本体
- `vite` … サンプルページを配信する開発サーバー
- `jquery` … サンプルページで使う jQuery（CDN を使わずオフラインで配信するため）

## テストの実行

```bash
npm test             # すべて実行
npm run test:01      # 01_basics だけ
npm run test:02      # 02_jquery_static だけ
npm run test:03      # 03_dynamic_dom だけ
npm run test:04      # 04_connect_browser のパターン 1 だけ
npm run test:04:connect  # 04 のパターン 2・3（デバッグモードの Chrome が必要。手順は 04 の README）
npm run test:05      # 05_locator だけ
npm run lib:01       # 06_library のスクリプト（lib:01〜lib:04。先に npm run serve）
npm run test:07      # 07_testgen の生成したテストだけ
npm run gen:07       # 07 の項目定義から境界値のケースを作って表示（gen:07:pairwise も）
npm run test:ui      # UI モード（1 ステップずつ画面を見ながら実行できる）
```

テスト実行時は `playwright.config.ts` の `webServer` 設定により、サンプルページ用の Vite 開発サーバー（設定は `vite.config.mts`）が自動で起動します。

## サンプルページをブラウザで見る

```bash
npm run serve
```

http://localhost:3000/ を開くと 01 のページが表示されます。

- http://localhost:3000/01_basics/site/
- http://localhost:3000/02_jquery_static/site/
- http://localhost:3000/03_dynamic_dom/site/
- http://localhost:3000/07_testgen/site/

サーバーは Vite の開発サーバーです（`npm run serve` = `vite`）。設定は `vite.config.mts` にあり、次のようにしています。

- リポジトリのルートをそのまま配信する（URL は `/フォルダ名/site/`）。複数の HTML ページを配信する `appType: 'mpa'` にしているので、存在しない URL は 404 になる
- `/vendor/jquery.js` へのアクセスに `node_modules` の jQuery を返す。ページ側は業務画面と同じ普通の `<script src>` で読むので、CDN なし・オフラインで動く
- `/` は 01 のページへ転送する
- HTML を保存するとブラウザが自動で再読み込みされる（Vite の機能）

Vite は配信した HTML に `<script type="module" src="/@vite/client">`（自動再読み込み用）を差し込みます。テストには影響しませんが、DevTools で見ると 1 行増えています。

## 便利なコマンド

```bash
npx playwright codegen http://localhost:3000/02_jquery_static/site/
```

`codegen` はブラウザ操作を記録してテストコードを生成します（先に `npm run serve` でサーバーを起動しておきます）。どの locator を使えばよいか迷ったときに便利です。

## 参考

- 公式ドキュメント（英語）: https://playwright.dev/docs/intro
- Locator: https://playwright.dev/docs/locators
- 自動待機: https://playwright.dev/docs/actionability
