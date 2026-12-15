# AI へのプロンプト例

手法 ②③⑤⑥⑦ で AI（Claude、GitHub Copilot Chat など）に渡すプロンプトの例です。
どれも「**インプットを貼る → 出力の形を決める → 守ってほしいルールを書く**」の 3 段で書いています。
出力の形とルールを書かないと、毎回違う書き方のコードが出てきて、レビューと手直しが大変になります。

> 社外の AI サービスに設計書やソースを貼ってよいかは、必ず社内のルールを確認してください。

---

## ② 手動テスト仕様書・画面設計書から Playwright のテストを作る

```text
あなたは Playwright（TypeScript）のテストを書くエンジニアです。
次の「手動テスト仕様書」の各行を、Playwright のテストに変換してください。

# インプット
## 手動テスト仕様書（CSV）
<2-manual-test-spec.csv の中身を貼る>

## 画面設計書（画面遷移・業務ルール）
<2-screen-design.md の中身を貼る>

## Page Object（このクラスを使って書く）
<generated/register-page.ts の中身を貼る>

# 出力の形
- 1 ファイル。test.describe('HR-010 社員登録（手動テスト仕様書より）') の中に、仕様書の 1 行 = 1 test
- テスト名は「No.<番号> <大項目>: <中項目>」
- beforeEach で RegisterPage を作って open() する

# ルール
- 画面の操作は Page Object のメソッドと locator だけを使う。page.locator を直接書かない
- 期待結果の文言は仕様書からそのまま写す。言い換えない
- waitForTimeout は使わない（expect が自動で待つ）
- 前提条件をコードで用意できない行は、テストの中にコメントで「要準備: …」と書く
- 仕様書から読み取れない点は推測で埋めず、最後に「確認が必要な点」として箇条書きにする
```

---

## ③ 画面の HTML から Page Object を作る

```text
次の HTML は、WebLogic 上の JSP が出力した業務画面です。画面は iframe[name="main"] の中に表示されます。
この画面の Playwright（TypeScript）の Page Object クラスを作ってください。

# インプット
## 画面の HTML（form の部分だけ）
<register.html の <form> 〜 </form> と、確認画面・完了画面の部分を貼る>

## アクセシビリティ スナップショット
<3-aria-snapshot.yml を貼る>

# 出力の形
- クラス名は RegisterPage。constructor(page: Page) で frame = page.frameLocator('iframe[name="main"]')
- 入力欄・ボタンごとに getter を 1 つ
- open()、fill(データ)、confirm() のような操作のメソッド
- 入力データの型（type Employee）

# locator のルール（上から順に優先）
1. ボタン・リンク: getByRole('button', { name: '表示文字' })
2. label が結び付いている欄: getByLabel
3. label が無い欄: locator('input[name="…"]')（name 属性）
4. class="txt-01" のような見た目用のクラス、nth、長い CSS パスは使わない
```

---

## ⑤ サーバーのソースからテスト観点を洗い出す

```text
次は Struts 1 の社員登録機能のソース一式です。
テスト観点（どんな入力・操作で、どうなるべきか）を洗い出し、表にしてください。

# インプット
<struts-config.xml、validation.xml、RegisterAction.java、ApplicationResources_ja.properties の該当部分を貼る>
<画面設計書があれば、それも貼る>

# 出力の形
| No | 観点 | 入力・操作 | 期待される結果（文言はプロパティファイルから） | 根拠（ファイル名と行） | 設計書に記載があるか |

# ルール
- validation.xml の depends（required、mask、maxlength、date、email）ごとに、正常と異常の両方を出す
- Action クラスの if 文の分岐は、すべての分岐を通る観点を出す
- 画面設計書と食い違う点、設計書に書かれていない点は「設計書に記載があるか」を「無し」にして目立たせる
- ソースに無いことは書かない
```

ソースは全部を渡すと長すぎて精度が落ちます。**1 画面分（Action 1 つ、Form 1 つ、その画面の validation と JSP）** に絞って渡すのが目安です。

---

## ⑥ アクセスログと業務マニュアルから業務シナリオを作る

```text
次は業務システムのアクセスログと、利用者向けの業務マニュアルです。
回帰テストで優先して自動化すべき「業務シナリオ」を作ってください。

# インプット
## アクセスログ（WebLogic access.log、IP アドレスは利用者ごとのセッションとみなす）
<6-access-log.txt を貼る。多い場合は集計した結果を貼る>

## 業務マニュアル
<6-business-manual.md を貼る>

# 出力の形
1. ログから読み取れる画面の流れ（URL の並び）と、その出現回数の表
2. よく使われる順に 3 つの業務シナリオ（名前、手順、使うデータの例、確認すること）
3. マニュアルの「よくある問い合わせ」から作る、誤操作のシナリオ

# ルール
- ログに無い画面遷移を想像で足さない
- 個人を特定できる値（IP アドレス、社員番号など）はそのまま使わず、架空の値に置き換える
```

---

## ⑦ AI エージェントに画面を探索させる

Playwright の MCP サーバー（`@playwright/mcp`）や Playwright Test Agents を入れた AI エージェントに、次のように頼みます。

```text
http://appserver:7001/hr/ の人事システムを操作して、「社員登録」画面のテスト計画を作ってください。
ログインはテスト用アカウント test01 を使います（パスワードは私が入力します）。

- 画面を実際に操作して、入力欄・ボタン・画面遷移・表示されるエラーメッセージを調べる
- 登録ボタンは押さない（本番データを作らないため。確認画面まで）
- 結果は specs/register.md に、シナリオごとの手順と期待結果の形で書く
- 期待結果は「画面に実際に表示されたもの」と「推測したもの」を分けて書く
```

出力の例 → [../generated/07-agent-plan.md](../generated/07-agent-plan.md)
