// Build a separate Windows x64 depot. Never replace an existing distribution.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const dist = path.join(root, 'dist'),
  electron = '45.8.2';
const zip = 'electron-v' + electron + '-win32-x64.zip';
const expected = '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3';
const rcHash = '3e7801db1a5edbec91b49a24a094aad776cb4515488ea5a4ca2289c400eade2a';
const fileHash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const run = (exe, args) => execFileSync(exe, args, { stdio: 'inherit', windowsHide: true });
if (process.platform !== 'win32') throw Error('Build this package on Windows.');
const out = path.resolve(process.argv[2] || path.join(root, 'build', 'win-' + pkg.version));
const cache = path.join(root, '.cache');
const archive = path.resolve(process.env.ELECTRON_ZIP || path.join(cache, zip));
const rcedit = path.resolve(process.env.RCEDIT || path.join(root, 'node_modules/rcedit/bin/rcedit-x64.exe'));
if (fs.existsSync(out)) throw Error('Supply a new output path. Already exists: ' + out);
if (!fs.existsSync(archive) && !process.env.ELECTRON_ZIP) {
  fs.mkdirSync(cache, { recursive: true });
  run('curl.exe', [
    '--proto',
    '=https',
    '--proto-redir',
    '=https',
    '--retry',
    '3',
    '-fLSs',
    '-o',
    archive,
    'https://github.com/electron/electron/releases/download/v' + electron + '/' + zip,
  ]);
}
if (fileHash(archive) !== expected || fileHash(rcedit) !== rcHash)
  throw Error('Build input integrity check failed.');
for (let i = 0; i < 5; i++) fs.accessSync(path.join(dist, 'media/scene-' + i + '.webp'));
const exe = path.join(out, 'WildGreens.exe'),
  resources = path.join(out, 'resources'),
  app = path.join(resources, 'app');
fs.mkdirSync(out, { recursive: true });
run('tar.exe', ['-xf', archive, '-C', out, '--exclude', 'resources/default_app.asar']);
if (fs.readFileSync(path.join(out, 'version'), 'utf8').trim() !== electron)
  throw Error('Unexpected runtime version');
fs.renameSync(path.join(out, 'electron.exe'), exe);
fs.mkdirSync(path.join(app, 'desktop'), { recursive: true });
for (const name of ['app.ico', 'main.cjs', 'preload.cjs', 'files.cjs'])
  fs.copyFileSync(path.join(root, 'desktop', name), path.join(app, 'desktop', name));
const product = pkg.productName;
fs.writeFileSync(
  path.join(app, 'package.json'),
  JSON.stringify(
    {
      name: pkg.name,
      productName: product,
      version: pkg.version,
      type: 'module',
      main: 'desktop/main.cjs',
      private: true,
    },
    null,
    2,
  ) + '\n',
);
for (const file of fs.readdirSync(dist, { recursive: true })) {
  const src = path.join(dist, file),
    dest = path.join(app, 'dist', file),
    st = fs.lstatSync(src);
  if (st.isDirectory()) continue;
  if (
    !st.isFile() ||
    !/^(?:(?:vendor|media|licenses)\/)?[\w.-]+\.(?:html|js|css|png|webp|woff2|ogg|txt)$/.test(
      file.split(path.sep).join('/'),
    )
  )
    throw Error('Unexpected asset ' + file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}
run(rcedit, [
  exe,
  '--set-icon',
  path.join(root, 'desktop/app.ico'),
  '--set-version-string',
  'ProductName',
  product,
  '--set-version-string',
  'FileDescription',
  product,
  '--set-version-string',
  'OriginalFilename',
  'WildGreens.exe',
  '--set-version-string',
  'InternalName',
  'WildGreens',
  '--set-version-string',
  'CompanyName',
  'Wild Greens Idle',
  '--set-version-string',
  'LegalCopyright',
  'Wild Greens Idle. Runtime licences included.',
  '--set-file-version',
  pkg.version + '.0',
  '--set-product-version',
  pkg.version + '.0',
]);
fs.writeFileSync(
  path.join(out, '开始游戏.txt'),
  '\ufeff' +
    [
      product + '   ' + pkg.version + '   Windows x64',
      '请将整个压缩包解压到一个文件夹，双击 WildGreens.exe。请保留旁边的文件和子目录。',
      '首次运行需要支持 WebGL 2 的显卡环境。游戏可离线游玩，进度只写在本机。',
      '点击野菜走近采集，WASD 步行，中键或右键拖动转向，滚轮缩放，C 回正。',
      'F 采集，Shift + F 连续采集，R 售卖，J 集市，T 小铺，M 地图，G 手记，P 摄影。',
      'Esc 暂停，F1 查看帮助，F11 全屏。画面不流畅可在设置里改为流畅画质和 30 帧。',
      '存档目录 %APPDATA%\\WildGreensIdle\\saves。可在标题页导入、导出或恢复自动备份。',
      '本构建为未签名的独立测试版。请使用可信来源的完整文件。',
      'Electron ' + electron + ' 的授权见 LICENSE 与 LICENSES.chromium.html。',
      'Three.js 的授权见 resources/app/dist/vendor/THREE-LICENSE.txt。',
      '马善政字体的授权见 resources/app/dist/licenses/MaShanZheng-OFL.txt。',
      '使用 OpenAI 工具辅助创作了插画、图标、配乐、环境声、文本、代码与程序化三维模型。运行时无内容生成服务。',
    ].join('\r\n') +
    '\r\n',
);
if (fs.existsSync(path.join(resources, 'default_app.asar'))) throw Error('Default app unexpectedly included');
console.log('Built', exe, fileHash(exe));
