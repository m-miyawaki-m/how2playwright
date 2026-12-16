# 画面項目定義: 受注管理（sample-jquery）

<!-- 指定方法の見本として、受注検索はラベル・表示名、該当なしメッセージは文字で指定している（ほかは id）。表の行の見本は sample-jquery に該当する画面が無いため testgen/operations.md を参照 -->

## 画面: 受注メニュー

- URL: /order.html
- 枠: #menu-frame
- 目印: -

| 項目名 | 指定方法 | id・画面の文字 | 種類 | 備考 |
| --- | --- | --- | --- | --- |
| 受注検索 | id | menu-search | リンク | 右の業務画面に受注検索を開く |
| 受注一覧（全件） | id | menu-list | リンク | 右の業務画面に全件の一覧を開く |

## 画面: 受注検索

- URL: /order.html?screen=search
- 枠: #content-frame
- 目印: #screen-title = 受注検索

| 項目名 | 指定方法 | id・画面の文字 | 種類 | 備考 |
| --- | --- | --- | --- | --- |
| キーワード | ラベル | | テキスト | 受注番号・顧客名の一部 |
| 区分 | ラベル | | プルダウン | すべて / ハードウェア / ソフトウェア / サービス |
| ステータス | ラベル | | プルダウン | すべて / 受付 / 対応中 / 完了 / キャンセル |
| 検索 | 表示名 | | ボタン | 受注一覧へ遷移 |
| クリア | 表示名 | | ボタン | 入力を空にする |

## 画面: 受注一覧

- URL: /order.html?screen=list
- 枠: #content-frame
- 目印: #screen-title = 受注一覧

| 項目名 | 指定方法 | id・画面の文字 | 種類 | 備考 |
| --- | --- | --- | --- | --- |
| 検索条件 | id | condition-text | 表示 | |
| 件数 | id | result-count | 表示 | 「n 件」 |
| 一覧 | id | result-body | 表 | 行は tr |
| 詳細 | id | .detail-button | 行内ボタン | 受注詳細へ遷移 |
| 該当なしメッセージ | 文字 | 該当するデータがありません。 | 表示 | |
| 検索条件に戻る | id | back-to-search-button | ボタン | |

## 画面: 受注詳細

- URL: -
- 枠: #content-frame
- 目印: #screen-title = 受注詳細

| 項目名 | 指定方法 | id・画面の文字 | 種類 | 備考 |
| --- | --- | --- | --- | --- |
| 受注番号 | id | detail-code | 表示 | |
| 顧客名 | id | detail-customer | 表示 | |
| ステータス | id | detail-status | プルダウン | 受付 / 対応中 / 完了 / キャンセル |
| メモ | id | detail-memo | テキスト | |
| 更新 | id | update-button | ボタン | 確認ダイアログを開く |
| 一覧へ戻る | id | back-to-list-button | ボタン | |
| メッセージ | id | message | 表示 | 更新結果 |
| 確認ダイアログ | id | confirm-dialog | ダイアログ | HTML で作ったダイアログ |
| ダイアログのメッセージ | id | confirm-dialog-message | 表示 | |
| OK | id | confirm-ok-button | ボタン | 確認ダイアログ内 |
| キャンセル | id | confirm-cancel-button | ボタン | 確認ダイアログ内 |
