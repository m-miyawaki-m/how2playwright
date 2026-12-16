# 05_locator: locator の使い方

**概要:** locator は「画面のどの要素を操作するか」を表す探し方です。
基本は **画面に見えているもの（役割・ラベル・文字）で探し**、iframe の中は **`frameLocator` で入ってから**探します。
locator は自分で考えるより、**codegen や Pick locator に作らせて、必要なところだけ直す**のが早くて確実です。

- 想定する画面: 外枠 + iframe、label の無い入力欄、画像ボタン、JS で作られる表、frameset 構成
- テスト（見本）: [locator.spec.ts](./locator.spec.ts)（このページのコードは、削除前の練習用画面で動作確認したものです）

> **注意:** 練習用の画面（`site/`）は削除しました。このフォルダの spec は **書き方の見本** で、`npm test` では実行しません。実際の画面に合わせて URL と locator を書き換えて使います。

---

## 1. 概念

### locator は「要素」ではなく「探し方」

```ts
const button = page.getByRole('button', { name: '検索' });  // この時点ではまだ探さない
await button.click();                                       // ここで探して、見つかったら押す
```

- 操作や `expect` をするたびに **その時点の画面から探し直す** ので、JS で後から作られた要素や、作り直された要素にも使えます。
- 見つかるまで、表示されて押せる状態になるまで **自動で待ちます**（[03_dynamic_dom](../03_dynamic_dom/README.md) 参照）。

### 1 つに決まらないとエラーになる（strict）

`click()` や `fill()` は、locator に当てはまる要素が 2 つ以上あるとエラーになります。
間違った要素を押してしまう事故を防ぐための仕組みです。一覧表の「詳細」リンクのように同じものが並ぶ場合は、**行で絞り込んでから**探します（2-2 参照）。

### iframe の中は「入ってから」探す

`page.getByLabel(...)` は、そのページ自身の要素しか探しません。iframe や frame の中の要素は、`frameLocator` でその枠に入ってから探します。
業務システムで「要素が見つからない」原因で一番多いのがこれです。

### 優先順位

上ほど画面の作りが変わっても壊れにくく、テストを読んだ人にも意味が伝わります。

| 順位 | 探し方 | 例 |
| --- | --- | --- |
| 1 | 役割と名前 | `getByRole('button', { name: '検索' })` |
| 2 | ラベル | `getByLabel('部署')` |
| 3 | 画面の文字・画像の代替テキスト | `getByText('お知らせ')`、`getByAltText('ログアウト')` |
| 4 | テスト用の属性・変わりにくい属性 | `getByTestId('search')`、`locator('input[name="empNo"]')`、`locator('#dept')` |
| 5 | 位置 | `.first()`、`.nth(1)`、`.last()` |
| 最後 | 見た目用のクラス名・長い CSS パス・XPath | `locator('.txt-01')`、`locator('xpath=//table/tbody/tr[2]/td[3]')` |

---

## 2. 主な手法

### 2-1. 探し方の一覧

| メソッド | 何で探すか | 業務画面での例 |
| --- | --- | --- |
| `getByRole(role, { name })` | ボタン・リンク・見出し・表の行やセルなど | `getByRole('button', { name: '検索' })`（`<input type="submit" value="検索">` も当てはまる） |
| `getByLabel(text)` | `<label>` が付いた入力欄 | `getByLabel('部署')` |
| `getByText(text)` | 表示されている文字 | `getByText('12/20 はシステム停止日です')` |
| `getByAltText(text)` | 画像の `alt` | 画像だけのボタン `getByAltText('ログアウト')` |
| `getByTitle(text)` | `title` 属性 | `getByTitle('業務画面')`（iframe の title にも使える） |
| `getByPlaceholder(text)` | 入力欄の placeholder | `getByPlaceholder('例: 1001')` |
| `getByTestId(id)` | `data-testid` 属性 | 画面を修正できるなら付けておくと確実 |
| `locator(css)` | CSS セレクター | `locator('input[name="empNo"]')`、`locator('#result tbody tr')` |
| `locator('xpath=...')` | XPath | ほかで探せないときだけ |

`getByRole` で使う主な役割: `button`、`link`、`textbox`、`checkbox`、`radio`、`combobox`（select）、`heading`、`row`、`cell`、`dialog`、`img`

### 2-2. 絞り込み・組み合わせ

```ts
// 「鈴木 一郎」の行の中の「詳細」リンク
const row = frame.getByRole('row').filter({ hasText: '鈴木 一郎' });
await row.getByRole('link', { name: '詳細' }).click();

// 位置で選ぶ（0 始まり）
const rows = frame.locator('#result tbody tr');
await expect(rows.first().getByRole('cell').nth(1)).toHaveText('佐藤 花子');

// どちらかが出ればよい
const button = frame.getByRole('button', { name: '検索' }).or(frame.getByRole('button', { name: '再検索' }));
```

| 書き方 | 意味 |
| --- | --- |
| `a.locator(b)` / `a.getByRole(...)` | a の中から b を探す |
| `.filter({ hasText: '文字' })` | その文字を含むものだけ |
| `.filter({ has: locator })` | 中に指定の要素を持つものだけ |
| `.filter({ hasNot: locator })` / `hasNotText` | 持たないものだけ |
| `.first()` / `.last()` / `.nth(i)` | 位置で 1 つ選ぶ |
| `.or(other)` | どちらかに当てはまるもの |
| `.and(other)` | 両方に当てはまるもの |

### 2-3. iframe・frame

```ts
// iframe の中に入る（name・id・title など、iframe 要素を指す CSS を渡す）
const frame = page.frameLocator('iframe[name="main"]');
await frame.getByLabel('部署').selectOption('dev');
await frame.getByRole('button', { name: '検索' }).click();

// 新しい書き方: iframe 要素の locator から contentFrame() で入る
const frame2 = page.getByTitle('業務画面').contentFrame();

// 入れ子の iframe はつなげる
const detail = page.frameLocator('#main-frame').frameLocator('#notice-detail');

// 古い frameset 構成の <frame> も同じ書き方
await page.frameLocator('frame[name="menu"]').getByRole('link', { name: 'お知らせ' }).click();
```

iframe の中身が切り替わっても（メニューで別画面を開いても）、`frameLocator` はそのまま使えます。

### 2-4. locator を自動で作る

**① codegen（操作を記録してコードにする）**

```bash
npx playwright codegen --channel chrome http://appserver:7001/myapp/
```

- Chrome が開くので、普段どおり画面を操作します。操作がそのままコードになり、iframe の中の操作は `frameLocator` 付きで出力されます。
- 右側の「Pick locator」で要素を指すと、その要素の locator だけを表示します。
- ログインが必要な画面は、1 回ログインした状態を保存して使い回せます。

  ```bash
  npx playwright codegen --channel chrome --save-storage=auth.json http://appserver:7001/myapp/   # ログインしてから閉じる
  npx playwright codegen --channel chrome --load-storage=auth.json http://appserver:7001/myapp/menu
  ```

  `auth.json` には Cookie などのログイン情報が入るので、Git に入れないでください。
- codegen は自分で Chrome を起動するので、**デバッグモードで起動済みの Chrome には接続できません**。その場合は次の ② を使います。

**② `page.pause()`（テストの途中で止めて調べる）**

```ts
test('調べる', async ({ cdpPage }) => {   // 04 の接続用フィクスチャ。通常の page でも同じ
  await cdpPage.pause();                  // ここで止まり、Playwright Inspector が開く
});
```

- Inspector の「Pick locator」で要素をクリックすると locator が表示されます。表示された locator を書き換えると、当てはまる要素が画面上で強調されるので、その場で試せます。
- 04 の接続用テスト（`npm run test:04:connect`）に入れれば、人がログインして開いた画面のまま調べられます。
- 止まっている間はテストの制限時間（30 秒）は数えられないので、ゆっくり調べられます。Inspector の「Resume」で続きを実行します。

**③ VS Code の拡張機能「Playwright Test for VSCode」**

- テストの実行ボタンと「Pick locator」が VS Code の中に出ます。②と同じことをエディタから行えます。

**④ Chrome の開発者ツール（最後の手段）**

- 要素を右クリック →「検証」で HTML を見て、`id`・`name`・`title` などの変わりにくい属性を探します。
- 開発者ツールの「Copy selector」で出る長い CSS（`body > div:nth-child(3) > ...`）は、画面が少し変わるだけで壊れるので、そのまま使わないでください。

---

## 3. 想定される利用方法

WebLogic 上の HTML + jQuery の業務画面で、よく出会う場面ごとの書き方です。

| 場面 | 書き方 | 注意 |
| --- | --- | --- |
| 普通のボタン・リンク | `getByRole('button', { name: '登録' })` | `<input type="submit" value="登録">` も button として探せる |
| label 付きの入力欄 | `getByLabel('部署')` | `<label for>` で結び付いているか、label の中に入力欄がある場合 |
| label の無い入力欄 | `locator('input[name="empNo"]')` | サーバーに送る `name` 属性は変わりにくい。`class="txt-01"` のような見た目用クラスは避ける |
| 画像だけのボタン | `getByAltText('ログアウト')`、`getByTitle('ログアウト')` | alt も title も無ければ `locator('img[src*="logout"]')` |
| 一覧表の特定の行の操作 | `getByRole('row').filter({ hasText: '鈴木 一郎' }).getByRole('link', { name: '詳細' })` | 行を「中の文字」で決めるので、並び順が変わっても壊れない |
| 一覧表の件数・並び | `expect(locator('#result tbody tr')).toHaveCount(3)` | 位置（`nth`）は並び順そのものを確認したいときに使う |
| iframe の中の画面 | `page.frameLocator('iframe[name="main"]').getBy...` | 一番多い「見つからない」原因。まず iframe の中か確認する |
| frameset の画面 | `page.frameLocator('frame[name="main"]')` | iframe と同じ書き方 |
| JS で後から作られる要素 | そのまま `expect(...)` や `click()` | 自動で待つ。`waitForTimeout` は使わない |
| 画面によって出るボタンが違う | `a.or(b)` | どちらかが出るまで待てる |
| 毎回変わる自動生成の id・クラス | 文字・役割・行で絞り込む | どうしても無理なら `locator('[id^="btn_"]')` のような前方一致 |
| デバッグモードの Chrome に接続して調べる | テストに `cdpPage.pause()` を入れる | 04 参照。codegen は接続できない |

### おすすめの進め方

1. **候補を作らせる:** codegen か Pick locator で、操作したい要素の locator を出す。
2. **直す:** 出てきた locator が「最後」の欄（クラス名・長い CSS・位置）に当たるなら、上の表を見て役割・ラベル・文字・`name` 属性に置き換える。
3. **確かめる:** テストで `expect(locator).toHaveCount(1)` や `toBeVisible()` を書いて実行し、1 つに決まって見えていることを確認する。

### 避けたい書き方

| 書き方 | 理由 | 代わりに |
| --- | --- | --- |
| `page.$('...')`、`page.waitForSelector('...')` | 古い書き方。自動待機や strict の仕組みが効かない | `page.locator('...')` |
| 長い CSS パス・絶対 XPath | 画面が少し変わるだけで壊れる | 役割・ラベル・文字・属性 |
| `page.waitForTimeout(1000)` | 遅く、不安定 | `expect(locator).toBeVisible()` など |
| `page.evaluate(() => $('#x').click())` | 人の操作と違い、画面が押せない状態でも動いてしまう | `locator('#x').click()` |

## 次へ

→ [06_library](../06_library/README.md): Selenium のようにライブラリとして使う
