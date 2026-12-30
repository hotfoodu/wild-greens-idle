import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
let n = 0;
for (const dir of ['dist', 'scripts', 'desktop', 'tests', '.']) {
  for (const file of fs.readdirSync(dir).filter((f) => /\.[mc]?js$/.test(f))) {
    const result = spawnSync(process.execPath, ['--check', dir + '/' + file], { encoding: 'utf8' });
    if (result.status !== 0) {
      process.stderr.write(result.stderr);
      process.exit(result.status || 1);
    }
    n++;
  }
}
console.log(n + ' modules passed syntax checks.');
