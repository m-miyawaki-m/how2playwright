# how2playwright

**概要:** Playwright の書き方を汎用的にまとめたリファレンス（[docs/](./docs/)）と、練習用の業務画面 [sample-jquery](https://github.com/m-miyawaki-m/sample-jquery) に対するテスト（[tests/](./tests/)）、画面定義から AI でテストを作るためのテンプレート（[testgen/](./testgen/)）です。
sample-jquery を起動してから `npm test` を実行します。必要なヘッダー（ModHeader で付けているもの）は config の `extraHTTPHeaders` で自動的に付きます。

## 構成

```
docs/                  … Playwright の書き方（どの画面にも使える汎用リファレンス）
tests/                 … sample-jquery の画面に対するテスト
  portal.spec.ts         ヘッダー表示、左メニューの開閉、ページ遷移
  order.spec.ts          検索 → 一覧 → 詳細、該当なし、クリア、条件の引き継ぎ
  detail-dialog.spec.ts  確認ダイアログ（OK・キャンセル・Esc）、API エラー（page.route）
  auth-header.spec.ts    ヘッダー確認画面、ヘッダー無しの 403、別ユーザーのヘッダー
  connect.cdp.spec.ts    起動済みの Chrome に接続して操作（npm run test:connect）
  cdp-fixture.ts         接続用のフィクスチャ
  generated/             testgen の記入例から AI で作ったテスト
testgen/               … 画面項目定義＋イベント定義 → テストを作るテンプレートと対応表（使い方は testgen/README.md）
.claude/skills/        … Claude Code 用スキル（playwright-testgen）
playwright.config.ts   … 接続先（BASE_URL）とヘッダーの設定
```

## docs（書き方のリファレンス）

| ファイル | 内容 |
| --- | --- |
| [01 基本](./docs/01-basics.md) | テストの形、操作（fill・selectOption・click など）、expect、値の読み取り |
| [02 locator](./docs/02-locator.md) | 探し方と優先順位、絞り込み、strict、jQuery セレクターとの対応、locator の作らせ方 |
| [03 iframe](./docs/03-iframe.md) | `frameLocator`、入れ子・frameset、iframe 内の遷移 |
| [04 待ち方と通信](./docs/04-waiting-network.md) | 自動待機、明示的な待ち、`waitForResponse`、`page.route` による差し替え、API 呼び出し |
| [05 ダイアログ](./docs/05-dialog.md) | 自作ダイアログ、alert / confirm、新しいタブ、ダウンロード |
| [06 リクエストヘッダー](./docs/06-headers.md) | `extraHTTPHeaders`（ModHeader の代わり）、テストごとの変更、その他の認証 |
| [07 起動済みの Chrome に接続](./docs/07-connect-browser.md) | `connectOverCDP`、デバッグモードの起動手順、注意点 |
| [08 ライブラリとして使う](./docs/08-library.md) | テストランナーなしのスクリプト、Selenium との対応表 |
| [09 座標で操作する](./docs/09-coordinates.md) | `page.mouse` / `page.keyboard` による座標クリック・入力、待ち、座標の調べ方（最後の手段） |

## 準備

- Node.js 20 以上
- Google Chrome（インストール済みのものを使います。`npx playwright install` は不要）
- sample-jquery（別のフォルダに clone して起動しておく）

```bash
# sample-jquery 側
npm install
npm start            # http://127.0.0.1:3000/

# このリポジトリ側
npm install
```

依存ライブラリは `@playwright/test` だけです。Edge を使う場合は config の `channel` を `'msedge'` に変えます。

## 設定（環境変数）

| 変数 | 既定値 | 説明 |
| --- | --- | --- |
| `BASE_URL` | `http://127.0.0.1:3000` | テスト対象の URL |
| `AUTH_HEADER_NAME` | `X-Auth-User` | 付けるヘッダー名（sample-jquery 側の `AUTH_HEADER_NAME` と合わせる） |
| `AUTH_HEADER_VALUE` | `taro` | ヘッダーの値（sample-jquery 側で `AUTH_HEADER_VALUE` を指定したら同じ値に） |
| `CDP_URL` | `http://localhost:9222` | 接続する Chrome のデバッグ用 URL（`test:connect` のみ） |

```powershell
# PowerShell の例
$env:AUTH_HEADER_NAME = "X-Employee-Id"; $env:AUTH_HEADER_VALUE = "E0001"; npm test
```

## 実行

```bash
npm test               # すべて実行（接続用のテストを除く）
npm run test:ui        # UI モード（1 ステップずつ画面を見ながら実行）
npm run test:connect   # 起動済みの Chrome に接続するテスト（手順は docs/07）
npx playwright test tests/order.spec.ts   # ファイルを指定して実行
```

- 詳細画面の「更新」はサーバーのメモリに残ります（sample-jquery を再起動すると元に戻る）。テストは他のテストが使わない受注（ORD-2026-016）のメモだけを変えています。
- locator を調べたいときは、テストに `await page.pause();` を入れて実行し、Inspector の「Pick locator」を使います（codegen はヘッダーを付けられないため）。

## 実行結果（エビデンス）

実行するたびに、次の場所に結果が残ります（config の `reporter` と `screenshot: 'on'`）。

| 場所 | 中身 |
| --- | --- |
| `playwright-report/index.html` | HTML レポート。テストごとの成否・手順・エラー・スクショ。`npx playwright show-report` で開く |
| `test-results/<ファイル名>-<テスト名>-default/` | そのテストのスクショ。`test-finished-1.png`（最後の画面、全テスト）と、イベント定義の「スクショ」で撮った `05-受注一覧.png` など（手順の番号順に並ぶ） |

- どちらも**次の実行で上書き（test-results は削除）されます**。エビデンスとして残すときは、実行後に 2 つのフォルダを日付などのフォルダへコピーします。
- 途中の画面を撮る書き方は [testgen/operations.md](./testgen/operations.md) の「スクショ」。動画・トレースは取りません。

## 参考

- 公式ドキュメント（英語）: https://playwright.dev/docs/intro
- Locator: https://playwright.dev/docs/locators
- 自動待機: https://playwright.dev/docs/actionability
