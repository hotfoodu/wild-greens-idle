const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path');
const root = path.join(__dirname, 'dist'),
  port = Number(process.env.PORT || 4175);
const mime = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  png: 'image/png',
  woff2: 'font/woff2',
  ogg: 'audio/ogg',
  txt: 'text/plain; charset=utf-8',
};
http
  .createServer((req, res) => {
    let file;
    try {
      file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
    } catch {
      res.writeHead(400);
      return res.end();
    }
    if (!file.startsWith(root + path.sep) && file !== root) {
      res.writeHead(403);
      return res.end();
    }
    const target =
      file === root || file === path.join(root, 'scene-3d') ? path.join(root, 'index.html') : file;
    fs.readFile(target, (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end('Not found');
      }
      res.setHeader('Content-Type', mime[path.extname(target).slice(1)] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.end(data);
    });
  })
  .listen(port, '127.0.0.1', () => console.log('Local: http://127.0.0.1:' + port));
