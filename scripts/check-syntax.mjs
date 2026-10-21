import fs from 'node:fs';import {spawnSync} from 'node:child_process';
for(const file of fs.readdirSync('dist').filter(f=>f.endsWith('.js'))){const result=spawnSync(process.execPath,['--check','dist/'+file],{encoding:'utf8'});if(result.status){process.stderr.write(result.stderr);process.exit(result.status);}}
console.log('Application JavaScript syntax checked.');
