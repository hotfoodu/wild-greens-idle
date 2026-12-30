const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const saveLimit = 1024 * 1024;
const names = new Map([
  ['greens-current', 'active.txt'],
  ['greens-options', 'settings.json'],
]);
for (let i = 0; i < 3; i++) {
  const name = 'wild-greens-v1' + (i ? '-slot' + i : '');
  for (const backup of [false, true])
    names.set(name + (backup ? '.bak' : ''), 'spring-' + (i + 1) + (backup ? '.backup' : '') + '.json');
}
function read(file, limit = saveLimit) {
  const fd = fs.openSync(file, 'r');
  try {
    const info = fs.fstatSync(fd);
    if (!info.isFile() || info.size > limit) throw Error('存档过大或格式无效');
    return fs.readFileSync(fd, 'utf8').replace(/^\uFEFF/, '');
  } finally {
    fs.closeSync(fd);
  }
}
function atomic(file, data) {
  const tmp = file + '.' + randomUUID() + '.tmp';
  let created = false;
  try {
    const handle = fs.openSync(tmp, 'wx', 0o600);
    created = true;
    try {
      fs.writeFileSync(handle, data);
      fs.fsyncSync(handle);
    } finally {
      fs.closeSync(handle);
    }
    fs.renameSync(tmp, file);
  } catch (e) {
    if (created)
      try {
        fs.unlinkSync(tmp);
      } catch {}
    throw e;
  }
}
function profile(directory) {
  fs.mkdirSync(directory, { recursive: true });
  const resolve = (key) => {
    const name = names.get(key);
    if (!name) throw Error('无效的存档位置');
    return path.join(directory, name);
  };
  return {
    getItem(key) {
      const file = resolve(key);
      try {
        return read(file);
      } catch (e) {
        if (e.code === 'ENOENT') return null;
        throw e;
      }
    },
    setItem(key, raw) {
      const file = resolve(key);
      if (typeof raw !== 'string' || Buffer.byteLength(raw) > saveLimit) throw Error('存档大小不正确');
      if (key === 'greens-current' && !/^[012]$/.test(raw)) throw Error('未知存档槽位');
      const v = JSON.parse(raw);
      if (key !== 'greens-current' && (!v || typeof v !== 'object' || Array.isArray(v)))
        throw Error('存档格式不符');
      if (key.startsWith('wild-greens-') && (!Number.isInteger(v.version) || !!v.debug))
        throw Error('无效版本');
      atomic(file, raw);
    },
  };
}
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  woff2: 'font/woff2',
  png: 'image/png',
  webp: 'image/webp',
  ogg: 'audio/ogg',
  svg: 'image/svg+xml',
  txt: 'text/plain; charset=utf-8',
};
function route(raw) {
  const url = new URL(raw);
  if (url.protocol !== 'spring:' || url.host !== 'play' || url.username || url.password) return null;
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (!/^(?:(?:media|vendor|licenses)\/)?[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)+$/.test(rel)) return null;
  const mime = types[rel.split('.').at(-1)];
  return mime ? { rel, mime } : null;
}
async function serve(req, root) {
  const asset = route(req.url);
  if (!asset || !['GET', 'HEAD'].includes(req.method)) return new Response('Not found', { status: 404 });
  try {
    const data = await fs.promises.readFile(path.join(root, asset.rel));
    const headers = {
      'Content-Type': asset.mime,
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
    };
    const range = req.headers.get('range');
    let start = 0,
      end = data.length - 1;
    if (range) {
      const parts = /^bytes=(\d+)-(\d*)$/.exec(range);
      if (parts) {
        start = Number(parts[1]);
        if (parts[2]) end = Math.min(end, Number(parts[2]));
      }
      if (!parts || start > end || start >= data.length)
        return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + data.length } });
      headers['Content-Range'] = `bytes ${start}-${end}/${data.length}`;
    }
    headers['Content-Length'] = String(end - start + 1);
    return new Response(req.method === 'HEAD' ? null : data.subarray(start, end + 1), {
      status: range ? 206 : 200,
      headers,
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
module.exports = { atomic, profile, read, route, serve, saveLimit };
