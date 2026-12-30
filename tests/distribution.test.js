import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { preview, verifyDepot } from '../scripts/steam-preview.mjs';
import { packageWindows, validateZipEntries } from '../scripts/package-win.mjs';
test('the local SteamPipe generator rejects missing, invalid or ambiguous IDs', () => {
  for (const id of ['', '0', '10x', '-1', '123"', 'abc', '4294967296', '1\n', undefined])
    assert.throws(() => preview(id, '3', 'game', 'output'));
  assert.throws(() => preview('1', '1', 'game', 'output'));
  assert.throws(() => preview('1', '2', 'game"\n', 'output'));
});
test('the SteamPipe VDF is restricted to preview and has no publication, login or branch commands', () => {
  const vdf = preview('1', '2', '有 空格/Windows', 'cache');
  assert.match(vdf, /"Preview" "1"/);
  assert.match(vdf, /"recursive" "1"/);
  assert.ok(vdf.includes('有 空格/Windows'));
  assert.doesNotMatch(vdf, /login|setlive|password|beta|\.env/i);
});

test('portable ZIP paths must be relative and unambiguous in Windows Explorer', () => {
  const entries = (...names) => names.map((name) => ({ path: name }));
  const exe = 'WildGreens.exe';
  assert.doesNotThrow(() =>
    validateZipEntries(entries(exe, '开始游戏.txt', 'resources/app/dist/index.html')),
  );
  for (const invalid of [
    './',
    './game.dll',
    'resources/./app',
    'dir/../game',
    '/absolute',
    'x\\file',
    'CON',
    'file. ',
    'D:/file',
    'x//y',
    'wildgreens.exe',
  ]) {
    assert.throws(() => validateZipEntries(entries(exe, invalid)), /Invalid Windows ZIP path/);
  }
  assert.throws(() => validateZipEntries(entries('folder/WildGreens.exe')), /missing from ZIP root/);
});

test(
  'Explorer opens a complete portable ZIP with Unicode paths and existing output is protected',
  { skip: process.platform !== 'win32', timeout: 180000 },
  (t) => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wild-greens-archive-test-'));
    t.after(() => fs.rmSync(temp, { recursive: true, force: true, maxRetries: 3 }));
    const dir = path.join(temp, '本地 测试');
    const names = [
      'WildGreens.exe',
      'LICENSE',
      'LICENSES.chromium.html',
      '开始游戏.txt',
      'resources/app/package.json',
      'resources/app/desktop/main.cjs',
      'resources/app/desktop/preload.cjs',
      'resources/app/dist/index.html',
      'resources/app/dist/media/trail.ogg',
      'resources/app/dist/vendor/THREE-LICENSE.txt',
      'resources/app/dist/licenses/MaShanZheng-OFL.txt',
    ];
    for (const name of names) {
      const file = path.join(dir, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(
        file,
        name.endsWith('package.json')
          ? JSON.stringify({ name: 'wild-greens-idle', main: 'desktop/main.cjs', version: '0.0.1' })
          : 'Example ' + name,
      );
    }
    const out = path.join(temp, '测试 便携包.zip');
    assert.throws(() => packageWindows(dir, path.join(dir, 'game.zip')), /outside the game directory/);
    const report = packageWindows(dir, out);
    assert.equal(report.files, verifyDepot(dir).files.length);
    assert.equal(report.size, fs.statSync(out).size);
    assert.throws(() => packageWindows(dir, out), /new .zip path/);
    assert.deepEqual(fs.readdirSync(temp).sort(), ['本地 测试', '测试 便携包.zip'].sort());
  },
);
