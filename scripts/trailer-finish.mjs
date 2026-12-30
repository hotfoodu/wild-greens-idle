import { execFileSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.resolve(process.env.GREEN_RELEASE || 'release');
const work = path.resolve(process.env.GREEN_PROOF || 'build/preview');
const ffmpeg = process.env.GREEN_FFMPEG || 'ffmpeg';
const manifest = JSON.parse(fs.readFileSync(path.join(work, 'trailer-cuts.json'), 'utf8'));
const t = manifest.duration;
const movie = path.join(output, 'Steam/trailer.mp4');
const poster = path.join(output, 'Steam/trailer-poster.png');
const run = (...args) =>
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-hide_banner', ...args], {
    stdio: 'inherit',
    windowsHide: true,
  });
const audio = (id) => path.join(root, 'dist/media/' + id + '.ogg');
if (t < 38 || t > 53.2) throw Error('Unexpected edit length');
const filter = `[1:a]volume=1.52[score];[2:a]volume=0.31[woods];[score][woods]amix=inputs=2:duration=first:normalize=0,atrim=duration=${t},afade=t=in:st=0:d=0.35,afade=t=out:st=${t - 2.24}:d=2.16,aresample=48000,alimiter=limit=0.91:level=disabled[mix]`;
run(
  '-i',
  path.join(work, 'gameplay.mp4'),
  '-i',
  audio('trail'),
  '-stream_loop',
  '-1',
  '-i',
  audio('woods'),
  '-filter_complex',
  filter,
  '-map',
  '0:v',
  '-map',
  '[mix]',
  '-r',
  '30',
  '-pix_fmt',
  'yuv420p',
  '-c:v',
  'libx264',
  '-preset',
  'medium',
  '-b:v',
  '20M',
  '-maxrate',
  '26M',
  '-bufsize',
  '40M',
  '-g',
  '60',
  '-vf',
  'fade=t=in:s=0:n=6,fade=t=out:s=' + (manifest.frames - 18) + ':n=18',
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-colorspace',
  'bt709',
  '-movflags',
  '+faststart',
  '-c:a',
  'aac',
  '-b:a',
  '192k',
  '-ac',
  '2',
  '-t',
  String(t),
  movie,
);
const moment = manifest.clips.find((c) => c.name === '06-water').start + 0.38;
run('-ss', String(moment), '-i', movie, '-frames:v', '1', '-update', '1', poster);
run('-xerror', '-i', movie, '-f', 'null', '-');
console.log('1080p video decoded', t, 's, cover frame at', moment);
