// サンプルページを配信するだけの小さな静的サーバー（外部ライブラリ不要）。
//   node server.js  →  http://localhost:3000/
// /vendor/jquery.js は node_modules の jQuery を返すので、CDN なしで動きます。
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function resolvePath(urlPath) {
  if (urlPath === '/vendor/jquery.js') {
    return require.resolve('jquery/dist/jquery.min.js');
  }
  const file = path.normalize(path.join(ROOT, decodeURIComponent(urlPath)));
  if (!file.startsWith(ROOT) || file.includes(`${path.sep}node_modules${path.sep}`)) return null;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) return path.join(file, 'index.html');
  return file;
}

http
  .createServer((req, res) => {
    const urlPath = new URL(req.url, `http://${req.headers.host}`).pathname;
    if (urlPath === '/') {
      res.writeHead(302, { Location: '/01_basics/site/' });
      return res.end();
    }
    const file = resolvePath(urlPath);
    if (!file || !fs.existsSync(file)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => console.log(`http://localhost:${PORT}/`));
