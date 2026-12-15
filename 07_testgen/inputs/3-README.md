# ③ 画面の HTML から生成するときのインプット

③ のインプットはファイルとして用意するものではなく、**動いている画面から取り出すもの** です。

| インプット | 取り出し方 | 中身 |
| --- | --- | --- |
| 画面の HTML | Chrome で右クリック →「ページのソースを表示」、または iframe の中で右クリック →「フレームのソースを表示」 | このサンプルでは [site/register.html](../site/register.html) |
| アクセシビリティ スナップショット | `npm run gen:07:snapshot`（[tools/snapshot.js](../tools/snapshot.js)。中で `ariaSnapshot()` を使う） | [3-aria-snapshot.yml](./3-aria-snapshot.yml)。役割・名前だけの短い木構造で、AI に渡しやすい |

HTML をそのまま渡すと長すぎることが多いので、`<form>` の部分だけを切り出すか、スナップショットを渡します。
