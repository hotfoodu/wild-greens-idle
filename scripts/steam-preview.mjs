// Writes a SteamPipe local preview recipe only. No Steam account or SDK needed to generate it.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
const digest = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const validId = (n) => typeof n === 'string' && /^[1-9][0-9]{0,9}$/.test(n) && Number(n) <= 4294967295;
export function preview(app, depot, content, build) {
  if (!validId(app) || !validId(depot) || app === depot)
    throw Error('Provide distinct numeric AppID and DepotID values issued by Steamworks.');
  const value = (loc) => {
    if (!loc || /["\r\n\0]/.test(loc)) throw Error('Invalid local path');
    return path.resolve(loc).split(path.sep).join('/');
  };
  return `"AppBuild"
{
  "AppID" "${app}"
  "Desc" "Wild Greens Idle Windows x64 preview"
  "Preview" "1"
  "ContentRoot" "${value(content)}"
  "BuildOutput" "${value(build)}"
  "Depots"
  {
    "${depot}"
    {
      "FileMapping"
      {
        "LocalPath" "*"
        "DepotPath" "."
        "recursive" "1"
      }
    }
  }
}
`;
}
export function verifyDepot(dir) {
  const root = fs.realpathSync(dir);
  const required = [
    'WildGreens.exe',
    'LICENSE',
    'LICENSES.chromium.html',
    'resources/app/package.json',
    'resources/app/desktop/main.cjs',
    'resources/app/desktop/preload.cjs',
    'resources/app/dist/index.html',
    'resources/app/dist/media/trail.ogg',
    'resources/app/dist/vendor/THREE-LICENSE.txt',
    'resources/app/dist/licenses/MaShanZheng-OFL.txt',
  ];
  for (const f of required) if (!fs.statSync(path.join(root, f)).isFile()) throw Error('Missing ' + f);
  const files = [];
  for (const name of fs.readdirSync(root, { recursive: true }).sort()) {
    const filename = path.join(root, name),
      st = fs.lstatSync(filename);
    if (
      st.isSymbolicLink() ||
      /(^|[\\/])(?:\.git|\.env|\.openai|node_modules|steam_appid.txt|default_app.asar|saves|reports|tests|scripts|.*\.(?:pfx|key|p12|pem|vdf|zip|log|tmp))($|[\\/])/i.test(
        name,
      )
    )
      throw Error('Excluded from release: ' + name);
    if (st.isFile())
      files.push({ path: name.replaceAll('\\', '/'), bytes: st.size, sha256: digest(filename) });
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'resources/app/package.json'), 'utf8'));
  if (pkg.main !== 'desktop/main.cjs' || pkg.name !== 'wild-greens-idle')
    throw Error('Wrong game entry point');
  return { version: pkg.version, bytes: files.reduce((n, f) => n + f.bytes, 0), files };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [app, depot, content, dest = 'steam/generated'] = process.argv.slice(2);
  if (!content) throw Error('Use npm run steam:preview -- APP_ID DEPOT_ID path/to/Windows [preview-dir]');
  const root = fs.realpathSync(content),
    folder = path.resolve(dest);
  const recipe = preview(app, depot, root, path.join(folder, 'cache'));
  const inventory = verifyDepot(root);
  if (folder === root || folder.startsWith(root + path.sep))
    throw Error('Keep the preview outside the game folder');
  fs.mkdirSync(folder, { recursive: true });
  const location = fs.realpathSync(folder);
  if (location === root || location.startsWith(root + path.sep))
    throw Error('Keep the preview outside the game folder');
  const vdf = path.join(folder, 'preview-' + app + '.vdf');
  fs.writeFileSync(vdf, recipe, { flag: 'wx' });
  fs.writeFileSync(path.join(folder, 'depot-' + depot + '.json'), JSON.stringify(inventory, null, 2) + '\n');
  console.log('Created', vdf, inventory.files.length, 'files. No upload was run.');
}
