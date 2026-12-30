// Prepare a ZIP that Windows Explorer can both open and extract. Never use
// "tar -a -cf game.zip -C Windows ." here: it creates a literal "./" root.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { deepStrictEqual } from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verifyDepot } from './steam-preview.mjs';

const script = fileURLToPath(new URL('./package-win.ps1', import.meta.url));
const project = path.resolve(path.dirname(script), '..');

export function validateZipEntries(files) {
  const names = new Set();
  for (const { path: name } of files) {
    const parts = name.split('/');
    if (
      parts.some(
        (s) =>
          !s ||
          /[. ]$|[\\:*?"<>|\u0000-\u001f]/.test(s) ||
          /^(?:con|aux|prn|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(s),
      ) ||
      names.has(name.toLowerCase())
    )
      throw Error('Invalid Windows ZIP path: ' + name);
    names.add(name.toLowerCase());
  }
  if (!files.some((f) => f.path === 'WildGreens.exe')) throw Error('WildGreens.exe missing from ZIP root');
}

export function packageWindows(dir, filename) {
  if (process.platform !== 'win32') throw Error('Windows Explorer is required for package verification.');
  const root = fs.realpathSync(dir);
  const inventory = verifyDepot(root);
  validateZipEntries(inventory.files);
  const output = path.resolve(
    filename || path.join(path.dirname(root), 'WildGreens-' + inventory.version + '-win-x64.zip'),
  );
  if (path.extname(output).toLowerCase() !== '.zip' || fs.existsSync(output))
    throw Error('Provide a new .zip path: ' + output);
  const dest = fs.realpathSync(path.dirname(output));
  const relative = path.relative(root, dest);
  if (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep))
    throw Error('Keep the ZIP outside the game directory.');
  const temp = fs.mkdtempSync(path.join(dest, 'wild-greens-zip-'));
  try {
    const manifest = path.join(temp, 'files.json');
    const archive = path.join(temp, 'game.zip');
    const extracted = path.join(temp, 'unpacked');
    fs.writeFileSync(manifest, JSON.stringify(inventory.files));
    fs.mkdirSync(extracted);
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-STA',
        '-File',
        script,
        '-ContentRoot',
        root,
        '-ManifestPath',
        manifest,
        '-ZipPath',
        archive,
        '-ExtractTo',
        extracted,
      ],
      { windowsHide: true, stdio: 'inherit' },
    );
    deepStrictEqual(verifyDepot(extracted), inventory, 'Windows Explorer extraction differs from the source');
    fs.copyFileSync(archive, output, fs.constants.COPYFILE_EXCL);
    return {
      output,
      files: inventory.files.length,
      size: fs.statSync(output).size,
      sha256: createHash('sha256').update(fs.readFileSync(output)).digest('hex'),
    };
  } finally {
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8')).version;
  console.log(
    packageWindows(process.argv[2] || path.join(project, 'build', 'win-' + version), process.argv[3]),
  );
}
