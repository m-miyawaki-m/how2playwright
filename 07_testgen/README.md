# 07_testgen: テストケースの自動生成

**概要:** テストケースの自動生成には、大きく分けて **①操作を記録する、②〜⑥手元の資料（仕様書・項目定義・HTML・ソース・ログ）から作る、⑦AI に画面を探索させる** の方法があります。
どれを使えるかは **手元にあるインプット** で決まり、WebLogic 上の既存の業務画面なら、現実的なのは **①記録（codegen）で正常系の土台を作り、②④仕様書・項目定義から入力チェックのケースを増やす** 組み合わせです。
ただし **期待値（この入力でこうなるのが正しい）だけは、どの方法でも自動では作れません。** 仕様書・メッセージ定義などの資料か、人の判断が必要です。

このフォルダには、手法ごとに **インプットのサンプル** と、そこから **生成したテスト（実際に動くもの）** を置いています。
対象は WebLogic + Struts 1 の「社員登録」画面を再現したサンプル（iframe の中に入力 → 確認 → 完了 の 3 画面）です。

```bash
npm run gen:07             # ④ 項目定義から境界値のケースを作って表示
npm run gen:07:pairwise    # ④ 因子表からペアワイズのケースを作って表示
npm run gen:07:snapshot    # ③ 画面のスナップショットを作る（TARGET_URL で対象の画面を指定）
```

> **注意:** 練習用の画面（`site/`）は削除しました。`generated/` のテストは、各手法で **生成した結果の見本** で、`npm test` では実行しません。実際の画面で使うときは `BASE_URL` を指定し、locator を画面に合わせて書き換えます。
> ③ のインプットだった画面の HTML は [inputs/3-register.html](./inputs/3-register.html) に残しています。

## ファイル一覧

| 手法 | インプット（inputs/） | 生成したもの（generated/） |
| --- | --- | --- |
| ① 操作記録 | 動いている画面と人の操作 | [01-recorded.spec.ts](./generated/01-recorded.spec.ts) |
| ② 仕様書から AI 生成 | [2-manual-test-spec.csv](./inputs/2-manual-test-spec.csv)、[2-screen-design.md](./inputs/2-screen-design.md) | [02-manual-spec.spec.ts](./generated/02-manual-spec.spec.ts) |
| ③ 画面の HTML から生成 | [3-register.html](./inputs/3-register.html)、[3-aria-snapshot.yml](./inputs/3-aria-snapshot.yml) | [register-page.ts](./generated/register-page.ts)（Page Object） |
| ④ 組み合わせ・境界値 | [4-field-definition.csv](./inputs/4-field-definition.csv)、[4-messages.csv](./inputs/4-messages.csv)、[4-pairwise-factors.csv](./inputs/4-pairwise-factors.csv) | [04-boundary.spec.ts](./generated/04-boundary.spec.ts)、[04-pairwise.spec.ts](./generated/04-pairwise.spec.ts)（生成スクリプト: [tools/gen-cases.js](./tools/gen-cases.js)） |
| ⑤ ソースから生成 | [5-source/](./inputs/5-source/)（struts-config.xml、validation.xml、Action、JSP、プロパティ） | [05-source-rules.spec.ts](./generated/05-source-rules.spec.ts) |
| ⑥ 操作ログ・業務手順 | [6-access-log.txt](./inputs/6-access-log.txt)、[6-business-manual.md](./inputs/6-business-manual.md) | [06-scenario.spec.ts](./generated/06-scenario.spec.ts) |
| ⑦ AI エージェントの探索 | URL とログイン情報 | [07-agent-plan.md](./generated/07-agent-plan.md)（テスト計画） |
| 共通 | AI へのプロンプト例: [7-prompts.md](./inputs/7-prompts.md) | |

---

## 1. 概念

### 「生成」で作れるもの、作れないもの

テストケースは「**何を入れて（入力）、何をして（操作）、どうなるべきか（期待値）**」の 3 つでできています。

| 部分 | 自動で作れるか | 作る元 |
| --- | --- | --- |
| 操作（どこを押す、どこに入れる） | 作れる | 画面そのもの（記録、HTML、探索） |
| 入力（どんな値を入れる） | かなり作れる | 項目定義（型・桁・必須）から境界値・同値クラスを機械的に作れる |
| 期待値（どうなるのが正しい） | **作れない** | 仕様書、メッセージ定義、人の判断。画面やソースから作ると「今の動きが正しい」前提のテストになる |

画面やソースから期待値まで作ったテストは、**「今と同じ動きをするか」を確かめる回帰テスト** としては役に立ちますが、**今の動きが間違っていても気付けません。**
生成したテストは、期待値の部分を人がレビューしてから採用します。

### 生成の 3 つの型

| 型 | やり方 | 例 | 特徴 |
| --- | --- | --- | --- |
| 記録する | 人の操作をコードにする | ① codegen | 確実に動くが、1 回の操作 = 1 本。確認（expect）は人が足す |
| 変換する | 資料を決まった規則か AI でテストにする | ②③④⑤⑥ | 資料の質がそのままテストの質になる。規則で作る（④）なら毎回同じ結果 |
| 探索する | AI が画面を操作して調べる | ⑦ | 資料が無くても始められる。結果は毎回違い、推測が混ざる |

### AI で作るか、規則（スクリプト）で作るか

| | 規則で作る（④ の gen-cases.js） | AI で作る（②③⑤⑥⑦） |
| --- | --- | --- |
| 向いているもの | 形が決まった資料（項目定義、因子表） | 文章の資料（仕様書、マニュアル）、ソース、HTML |
| 結果 | 毎回同じ。抜けが無い | 毎回少し違う。抜けや思い込みが混ざる |
| 手間 | 最初にスクリプトを書く | プロンプトを書いて、出力をレビューする |

おすすめは、**形が決まった部分は規則で、それ以外は AI で下書きして人が直す** 分担です。

---

## 2. 主な手法

### 2-1. ① 操作記録（codegen）

**インプット:** 動いている画面と、人が 1 回操作すること

```bash
npx playwright codegen --channel chrome http://appserver:7001/hr/
```

**出力（codegen がそのまま出したコード）:**

```ts
test('test', async ({ page }) => {
  await page.goto('http://appserver:7001/hr/');
  await page.locator('iframe[name="main"]').contentFrame().getByRole('row', { name: '社員番号* （半角数字6桁）' }).getByRole('textbox').click();
  await page.locator('iframe[name="main"]').contentFrame().getByRole('row', { name: '社員番号* （半角数字6桁）' }).getByRole('textbox').fill('200101');
  await page.locator('iframe[name="main"]').contentFrame().locator('input[name="empName"]').click();
  await page.locator('iframe[name="main"]').contentFrame().locator('input[name="empName"]').fill('佐藤 一郎');
  // …（中略）…
  await page.locator('iframe[name="main"]').contentFrame().getByRole('button', { name: '確認' }).click();
  await page.locator('iframe[name="main"]').contentFrame().getByRole('button', { name: '登録' }).click();
});
```

**直したもの:** [generated/01-recorded.spec.ts](./generated/01-recorded.spec.ts)

| 直す点 | 理由 |
| --- | --- |
| `getByRole('row', { name: '社員番号* （半角数字6桁）' })` → `locator('input[name="empNo"]')` | 行の表示文字が変わると壊れる。`name` 属性の方が変わりにくい（05 参照） |
| `click()` の直後の `fill()` は `click()` を消す | `fill()` だけで入力できる |
| `expect` を足す | codegen は操作しか記録しない。確認したいことは人が決める |

**起動済み Chrome に接続する運用（04）の場合:** codegen はデバッグモードの Chrome に接続できません。テストの途中に `page.pause()` を入れて実行すると、開いた Playwright Inspector の「Record」で同じように記録できます。

### 2-2. ② 仕様書・設計書から AI 生成

**インプット:**

- 手動テスト仕様書（Excel を CSV にしたもの）: [inputs/2-manual-test-spec.csv](./inputs/2-manual-test-spec.csv)

  | No | 大項目 | 中項目 | 前提条件 | 操作手順 | 入力データ | 期待結果 |
  | --- | --- | --- | --- | --- | --- | --- |
  | 3 | 入力チェック | 社員番号 未入力 | 社員登録画面を開いている | 1. 社員番号以外を入力する 2. 確認ボタンを押す | 社員番号=（空） | 「社員番号は必須です。」と表示される |
  | 5 | 入力チェック | 社員番号 重複 | 社員番号100001が登録済み | 1. 社員番号に登録済みの番号を入力する 2. 確認ボタンを押す | 社員番号=100001 | 「その社員番号は既に登録されています。」と表示される |

- 画面設計書（画面遷移・業務ルール）: [inputs/2-screen-design.md](./inputs/2-screen-design.md)
- ③ で作った Page Object（これを使うよう指示すると、出てくるコードが揃う）

**プロンプト:** [inputs/7-prompts.md の ②](./inputs/7-prompts.md)

**出力:** [generated/02-manual-spec.spec.ts](./generated/02-manual-spec.spec.ts)（仕様書の 1 行 = 1 テスト）

```ts
test('No.5 入力チェック: 社員番号 重複', async () => {
  // 前提条件「社員番号100001が登録済み」… 実環境ではテスト用データの準備が別に必要
  await p.fill({ ...VALID, empNo: '100001' });
  await p.confirm();
  await expect(p.errors).toHaveText(['その社員番号は既に登録されています。']);
});
```

**ポイント:**

- 手動テスト仕様書は **期待値がすでに書かれている** ので、最も効果が高いインプットです。ほぼ機械的に変換できます。
- 「前提条件」（データが登録済み、など）はコードにできないことが多いです。プロンプトで「できないものはコメントで残す」と指示します。
- Excel から CSV に保存するときは「CSV UTF-8」を選びます（Shift_JIS のままだと文字化けすることがあります）。セル内改行はダブルクォートで囲まれて出力されます。

### 2-3. ③ 画面の HTML から生成

**インプット:** 画面の HTML（JSP の出力）と、アクセシビリティ スナップショット

```html
<!-- inputs/3-register.html の抜粋。label が無く、name 属性と見た目用クラスだけがある古い画面の形 -->
<tr><th>社員番号<span class="req">*</span></th>
    <td><input type="text" name="empNo" class="txt-01" size="8"> （半角数字6桁）</td></tr>
```

```yaml
# inputs/3-aria-snapshot.yml の抜粋（npm run gen:07:snapshot で作成）
- row "社員番号* （半角数字6桁）":
  - rowheader "社員番号*"
  - cell "（半角数字6桁）":
    - textbox
- radio "正社員" [checked]
- button "確認"
```

スナップショットは HTML より短く、役割（button、textbox）と名前だけなので AI に渡しやすい形です。取り出し方は [inputs/3-README.md](./inputs/3-README.md)。

**プロンプト:** [inputs/7-prompts.md の ③](./inputs/7-prompts.md)

**出力:** [generated/register-page.ts](./generated/register-page.ts)（Page Object: 画面の部品と操作をまとめたクラス）

```ts
export class RegisterPage {
  constructor(readonly page: Page) {
    this.frame = page.frameLocator('iframe[name="main"]');
  }
  get empNo() { return this.frame.locator('input[name="empNo"]'); }
  get confirmButton() { return this.frame.getByRole('button', { name: '確認' }); }
  async fill(e: Partial<Employee>) { … }
}
```

**ポイント:** HTML からは **操作（どこに何があるか）** は作れますが、**期待値** は作れません。③ は他の手法の土台（部品）として使います。②④⑤⑥ の生成テストはすべてこの Page Object を使っています。

### 2-4. ④ 組み合わせ・境界値の生成（規則で作る）

**インプット 1:** 項目定義 [inputs/4-field-definition.csv](./inputs/4-field-definition.csv)

| 項目ID | 項目名 | 型 | 必須 | 最小桁 | 最大桁 | 選択肢 |
| --- | --- | --- | --- | --- | --- | --- |
| empNo | 社員番号 | 半角数字 | ○ | 6 | 6 | |
| empName | 氏名 | 文字列 | ○ | 1 | 20 | |
| empKana | フリガナ | 全角カナ | | 0 | 40 | |
| birthDate | 生年月日 | 日付 | ○ | 10 | 10 | |
| deptCd | 部署 | 選択 | ○ | | | 01:営業部/02:開発部/03:総務部 |

**インプット 2:** メッセージ定義（期待値の元） [inputs/4-messages.csv](./inputs/4-messages.csv)

| メッセージID | 文言 |
| --- | --- |
| E001 | {0}は必須です。 |
| E002 | {0}は{1}文字以内で入力してください。 |
| E003 | {0}は半角数字{1}桁で入力してください。 |

**生成の規則（[tools/gen-cases.js](./tools/gen-cases.js)）:**

| 型 | 作るケース |
| --- | --- |
| すべて（必須） | 未入力 → E001 |
| 半角数字（n 桁） | n 桁（正常）、n-1 桁・n+1 桁（境界・異常）、全角数字・英字混じり（文字種・異常） → E003 |
| 文字列（最大 n） | n 文字（正常）、n+1 文字 → E002 |
| 全角カナ | n 文字（正常）、n+1 文字 → E002、ひらがな・半角カナ → E004 |
| 日付 | うるう日（正常）、存在しない日付・区切り違い・0 埋めなし → E005 |
| 選択 | 選択肢をすべて 1 回ずつ（正常） |

**出力:** `npm run gen:07` で 33 ケース。テストは [generated/04-boundary.spec.ts](./generated/04-boundary.spec.ts) の 1 つだけで、ケースの数だけ繰り返します。

```
│ 'empNo-3'   │ '社員番号: 5桁（境界・異常）'    │ '33333'   │ '社員番号は半角数字6桁で入力してください。' │
│ 'empName-3' │ '氏名: 21文字（境界・異常）'     │ 'あ…(21)' │ '氏名は20文字以内で入力してください。'      │
```

**インプット 3:** 因子表（組み合わせ） [inputs/4-pairwise-factors.csv](./inputs/4-pairwise-factors.csv)

| 因子 | 水準1 | 水準2 | 水準3 |
| --- | --- | --- | --- |
| 雇用区分 | 正社員 | 契約社員 | 派遣 |
| 部署 | 営業部 | 開発部 | 総務部 |
| フリガナ / メールアドレス / 内線番号 | あり | なし | |

**出力:** `npm run gen:07:pairwise` で、全組み合わせ 72 通り → **9 ケース**（どの 2 因子を取っても、水準の組み合わせが 1 回は出る「ペアワイズ法」）。テストは [generated/04-pairwise.spec.ts](./generated/04-pairwise.spec.ts)。

**ポイント:**

- 規則で作るので、**項目定義を直せばケースも自動で増減** します。AI のような抜けやぶれがありません。
- 期待値はメッセージ定義から作っているので、設計書が正しければテストも正しくなります。
- 「契約社員なら契約終了日が必要」のような **因子どうしの制約** は、生成の前に人が決めて入れます。
- ペアワイズの専用ツール（PICT など）もありますが、このリポジトリでは依存を増やさないために素朴な方法を自前で書いています。

### 2-5. ⑤ ソースコードから生成

**インプット:** [inputs/5-source/](./inputs/5-source/)

| ファイル | 分かること |
| --- | --- |
| [struts-config.xml](./inputs/5-source/struts-config.xml) | 画面遷移（input / confirm / complete） |
| [validation.xml](./inputs/5-source/validation.xml) | 項目ごとの入力チェック（required、mask、maxlength、date、email） |
| [RegisterAction.java](./inputs/5-source/RegisterAction.java) | validation.xml では書けない業務ルール、画面遷移の分岐 |
| [register.jsp](./inputs/5-source/register.jsp) | 画面の項目と `name` 属性（locator に使える） |
| [ApplicationResources_ja.properties](./inputs/5-source/ApplicationResources_ja.properties) | 表示文言とエラーメッセージ（期待値の文言） |

```java
// RegisterAction.java の抜粋: 設計書に無いルール
if (!"1".equals(f.getEmpType())) {
    if (StringUtils.isEmpty(f.getContractEnd())) {
        errors.add("contractEnd", new ActionMessage("errors.required", "契約終了日"));
    }
}
```

**プロンプト:** [inputs/7-prompts.md の ⑤](./inputs/7-prompts.md)

**出力（AI が作る観点表の例）:**

| No | 観点 | 入力・操作 | 期待される結果 | 根拠 | 設計書に記載 |
| --- | --- | --- | --- | --- | --- |
| 1 | 社員番号の形式 | `12345` | 社員番号は半角数字6桁で入力してください。 | validation.xml empNo mask | あり |
| 2 | 契約社員で契約終了日なし | 雇用区分=契約社員、契約終了日=空 | 契約終了日は必須です。 | RegisterAction.java validateBusiness | **無し** |
| 3 | 正社員で契約終了日に値あり | 雇用区分=正社員、契約終了日=でたらめ | エラーにならない | 同上（empType=1 はチェックしない） | **無し** |

→ テストにしたもの: [generated/05-source-rules.spec.ts](./generated/05-source-rules.spec.ts)

**ポイント:**

- **仕様書と実装のずれ** を見つけるのに一番向いています（このサンプルでは契約終了日のルールが設計書から漏れていた）。
- ソースから作ったテストは「今の実装どおり」の確認です。観点表の「設計書に記載: 無し」の行は、業務の担当者に正しいか確認してから採用します。
- AI に渡す範囲は **1 画面分** に絞ります（Action 1 つ、Form 1 つ、その画面の validation と JSP）。全部渡すと精度が落ちます。
- プロパティファイルが `社員…` のように変換されている場合は、`native2ascii -reverse` などで戻してから渡すと読みやすくなります。

### 2-6. ⑥ 操作ログ・業務手順から生成

**インプット:**

- アクセスログ [inputs/6-access-log.txt](./inputs/6-access-log.txt)

  ```
  2026-11-04 09:03:40 10.1.20.31 POST /hr/register.do?method=confirm 200 0.120
  2026-11-04 09:05:30 10.1.20.31 POST /hr/register.do?method=back 200 0.035
  2026-11-04 09:06:02 10.1.20.31 POST /hr/register.do?method=confirm 200 0.121
  2026-11-04 09:06:09 10.1.20.31 POST /hr/register.do?method=register 200 0.205
  ```

- 業務マニュアル [inputs/6-business-manual.md](./inputs/6-business-manual.md)（毎月 1 日に何人も続けて登録する、契約社員は契約終了日を入れる、よくある誤り など）

**プロンプト:** [inputs/7-prompts.md の ⑥](./inputs/7-prompts.md)

**出力（ログの集計の例）:**

| 画面の流れ | 回数 | 読み取れること |
| --- | --- | --- |
| 確認 → 登録 | 1 | 基本の流れ |
| 確認 → 戻る → 確認 → 登録 | 1 | 確認画面で誤りに気付いて直している |
| 確認 → 確認 → 確認 → 登録 | 1 | 入力エラーを何度か直している |
| 登録 → 続けて登録 | 1 | 1 回の作業で複数人を続けて登録している |

→ テストにしたもの: [generated/06-scenario.spec.ts](./generated/06-scenario.spec.ts)（3 人を続けて登録し、途中で 1 回戻って直す業務シナリオ）

**ポイント:** 「実際によく使われる流れ」が分かるので、**回帰テストで何から自動化するかの優先順位づけ** に向いています。ログには個人を特定できる値が含まれるので、AI に渡す前に置き換えるか、集計した結果だけを渡します。

### 2-7. ⑦ AI エージェントによる探索

**インプット:** 画面の URL とログイン情報（だけ）

Playwright には AI エージェントに画面を操作させる仕組みがあります。

| 仕組み | 内容 |
| --- | --- |
| Playwright MCP（`@playwright/mcp`） | Claude などの AI がブラウザを操作できるようにする MCP サーバー。画面をスナップショットで読んで操作する |
| Playwright Test Agents（`npx playwright init-agents --loop=claude` など） | planner（画面を探索してテスト計画を Markdown で書く）、generator（計画からテストを書く）、healer（失敗したテストを直す）の 3 つのエージェント定義を作る |

**プロンプト:** [inputs/7-prompts.md の ⑦](./inputs/7-prompts.md)

**出力:** [generated/07-agent-plan.md](./generated/07-agent-plan.md)（テスト計画。「観察」と「推測」を分けて書かせている）

**ポイント:**

- 資料が何も無くても始められるので、**初期調査** に向いています。
- 結果は毎回違い、推測が混ざります。**登録・更新・削除のボタンを押させない** ように指示し、本番ではなくテスト環境で使います。
- どちらも追加のパッケージ（`@playwright/mcp`）や AI 側の設定が必要です。このリポジトリには入れていません。

---

## 3. 想定される利用方法

### 手元のインプットから手法を選ぶ

| 手元にあるもの | 使う手法 | 効果 |
| --- | --- | --- |
| 既存の手動テスト仕様書（Excel） | ② | **最も効果が高い。** 期待値まで書かれているので、ほぼ機械的に変換できる |
| 画面設計書の項目定義・メッセージ定義 | ④ | 入力チェックのケースを規則で大量に作れる |
| 動いている画面だけ | ①③（⑦） | 操作の部分と Page Object を作れる。期待値は人が決める |
| サーバーのソース | ⑤ | 設計書と実装のずれ、設計書に無いルールが見つかる |
| アクセスログ、業務マニュアル | ⑥ | よく使われる業務シナリオ。回帰テストの優先順位 |
| 何も無い（調査から） | ⑦ → ① | AI に探索させてテスト計画を作り、人が確認する |

### おすすめの進め方

1. **代表的な画面を 1 つ決める。** 入力項目が多く、よく使われる画面（登録・検索）が向いています。
2. **③ で Page Object を作る。** 画面の HTML かスナップショットから AI で下書きし、locator を 05 のルールで直します。
3. **① で正常系を 1 本記録する。** codegen（起動済み Chrome なら `page.pause()`）。Page Object を使う形に直します。
4. **② か ④ で入力チェックを増やす。** 手動テスト仕様書があれば ②、項目定義があれば ④。
5. **⑤ でずれを探す。** 設計書に無いルールが見つかったら、業務の担当者に確認してからテストに足します。
6. **人が期待値をレビューして確定する。** 生成したテストは、ここを通ったものだけを残します。

### 業務画面で生成するときの注意

| 注意 | 対策 |
| --- | --- |
| 画面が iframe の中にある | プロンプトに「画面は `iframe[name="main"]` の中」と必ず書く。書かないと `page.locator` で直接探すコードが出てきて動かない |
| label の無い入力欄が多い | 「label が無い欄は `name` 属性で探す」とルールを書く。見た目用の `class` を使わせない |
| 登録・更新はデータが残る | テスト環境で実行する。前提データの準備と後片付けを決めておく（生成では作れない） |
| 社外の AI に資料を渡す | 設計書・ソース・ログを社外のサービスに貼ってよいか、社内のルールを先に確認する |
| AI の出力は毎回違う | 出力の形とルールをプロンプトに書き、同じプロンプトを使い回す（[7-prompts.md](./inputs/7-prompts.md)） |
| 生成したテストが多すぎる | 全部を残さない。境界値は ④ の 1 ファイルにまとめ、業務シナリオは ⑥ で優先度の高いものだけにする |

## 次へ

→ [README](../README.md) に戻る
