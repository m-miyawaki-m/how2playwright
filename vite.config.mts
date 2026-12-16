import { defineConfig, type Plugin } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';

// サンプルページ（各フォルダの site/）を配信する Vite の設定。
//   npm run serve  →  http://localhost:3000/
// リポジトリのルートをそのまま配信するので、URL は従来どおり /02_jquery_static/site/ のようになります。

const require = createRequire(import.meta.url);

// 各ページは <script src="/vendor/jquery.js"> で jQuery を読む（業務画面と同じ「普通の script タグ」の形）。
// そのパスに npm の jQuery を返すので、CDN なしで動きます。/ は 01 のページへ転送します。
function samplePages(): Plugin {
  const jqueryFile = require.resolve('jquery/dist/jquery.min.js');
  return {
    name: 'how2playwright-sample-pages',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlPath = (req.url ?? '').split('?')[0];
        if (urlPath === '/') {
          res.writeHead(302, { Location: '/01_basics/site/' });
          return res.end();
        }
        if (urlPath === '/vendor/jquery.js') {
          res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
          return res.end(fs.readFileSync(jqueryFile));
        }
        next();
      });
    },
  };
}

export default defineConfig({
  root: '.',
  // 複数の HTML ページをそのまま配信する（存在しない URL は 404。SPA の index.html へのフォールバックはしない）
  appType: 'mpa',
  plugins: [samplePages()],
  server: {
    port: 3000,
    strictPort: true,
    // テスト結果やスクリプトの出力でページが再読み込みされないよう、監視から外す
    watch: { ignored: ['**/test-results/**', '**/playwright-report/**', '**/06_library/output/**'] },
  },
  // npm パッケージを import するページはないので、依存の事前バンドルは行わない
  optimizeDeps: { noDiscovery: true, include: [] },
});
