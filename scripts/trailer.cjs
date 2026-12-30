// Sequential cuts from the off-screen 3D game and its real menus. This harness
// never adds items, gold, powers or gameplay features to a recorded save.
const { stage } = require('./stage.cjs'),
  { setup } = require('./showcase.cjs');
const { spawn } = require('node:child_process'),
  { once } = require('node:events');
const path = require('node:path'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
const output = path.resolve(process.env.GREEN_RELEASE || 'release');
const work = path.resolve(process.env.GREEN_PROOF || 'build/preview');
const ffmpeg = process.env.GREEN_FFMPEG || 'ffmpeg';
const fps = 30,
  W = 1920,
  H = 1080;
const draft = path.join(work, 'gameplay.mp4');
const manifest = { fps, width: W, height: H, clips: [] };
stage(
  async (env) => {
    const { go, wait, delay, act, paint, key, tap } = env;
    fs.mkdirSync(work, { recursive: true });
    const { view, dig } = await setup(env);
    const enc = spawn(
      ffmpeg,
      [
        '-y',
        '-loglevel',
        'error',
        '-hide_banner',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'bgra',
        '-s:v',
        W + 'x' + H,
        '-r',
        '30',
        '-i',
        'pipe:0',
        '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '13',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-an',
        draft,
      ],
      { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
    );
    const done = once(enc, 'close');
    let frames = 0;
    const clip = async (name, sec, steps = [], staticUI = false) => {
      const count = Math.round(sec * fps);
      await paint(85);
      const clock = performance.now(),
        start = frames;
      let seq = -1,
        last,
        repeat = 0;
      for (let j = 0; j < count; j++) {
        const t = j / fps;
        while (steps.length && t >= steps[0][0]) await steps.shift()[1]();
        const ms = clock + 1000 * t - performance.now();
        if (ms > 1) await delay(ms);
        const current = env.frame;
        if (seq !== env.seq) {
          seq = env.seq;
          last = current.toBitmap();
        } else repeat++;
        if (!last || last.length !== W * H * 4) throw Error('Unexpected capture dimensions');
        if (!enc.stdin.write(last)) await once(enc.stdin, 'drain');
        frames++;
        if (j === Math.round(count * 0.52))
          fs.writeFileSync(
            path.join(work, 'cut-' + name + '.jpg'),
            current.resize({ width: 560 }).toJPEG(94),
          );
      }
      const actual = +((performance.now() - clock) / 1000).toFixed(2);
      const data = { name, start: start / fps, frames: count, actual, repeat, staticUI };
      manifest.clips.push(data);
      console.log('Shot', name, sec, actual, repeat);
    };
    const move = (code) => () => key(code),
      release = (code) => () => key(code, 'keyUp');
    try {
      await view('hands');
      await clip('01-hands', 3.62, [[0.21, () => dig()]]);
      await wait('g.run.s.cut>=6');
      tap('R');
      await clip('02-sell', 3.38);
      await wait('g.run.s.fair.sales>0');
      await act('village');
      await clip('03-village', 3.52, [[1.68, () => act('claim:0', 0)]], true);
      await act('close');
      await view('meadow');
      await clip('04-slope', 3.45, [
        [0.27, move('W')],
        [1.13, release('W')],
        [1.19, () => dig()],
      ]);
      await act('shop');
      await clip('05-shop', 2.13, [], true);
      await act('close');
      await view('stream');
      await clip('06-water', 3.27, [
        [0.73, () => dig()],
        [2.3, () => tap('F')],
      ]);
      await view('wood');
      await act('map');
      await clip('07-map', 2.2, [], true);
      await act('close');
      await clip('08-sickle', 3.91, [
        [0.15, () => dig()],
        [2.79, () => tap('F')],
      ]);
      tap('P');
      await wait("g.view.mode==='observe'");
      await act('focusAnimal');
      await wait('g.view.wildlifeFrame()?.ready');
      await clip('09-rabbit', 3.68, [[2.19, () => tap('F')]], true);
      await wait('g.page==="album"');
      await act('close');
      await view('evening');
      await clip('10-sunset', 3.86, [
        [0.81, () => dig()],
        [2.7, () => tap('F')],
      ]);
      await view('harvester', { x: 1.16, z: 3.82, yaw: 0, orbit: [0.085, 0.056, -1.87] });
      await clip('11-mower', 2.95, [
        [0.35, move('S')],
        [0.4, move('Space')],
        [2.3, release('Space')],
        [2.38, release('S')],
      ]);
      await view('tractor');
      await delay(2430);
      await clip('12-tractor', 3.42, [
        [0.37, move('S')],
        [0.42, move('Space')],
        [2.7, release('Space')],
        [2.79, release('S')],
      ]);
      await view('starlight', { tool: 4 });
      await clip('13-moon', 3.93, [
        [0.58, () => dig()],
        [2.83, () => tap('F')],
      ]);
      await view('oldtown', { tool: 1 });
      await act('village');
      await act('ending');
      await wait('g.festival!==null');
      await clip('14-party', 3.69);
      await go(
        `(async()=>{const im=new Image();im.src='data:image/png;base64,${fs.readFileSync(path.join(output, 'Steam/art/main.png')).toString('base64')}';await im.decode();im.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;object-fit:cover;z-index:9999999';document.body.append(im);return true})()`,
      );
      await clip('15-logo', 3.48, [], true);
      manifest.frames = frames;
      manifest.duration = frames / fps;
      fs.writeFileSync(path.join(work, 'trailer-cuts.json'), JSON.stringify(manifest, null, 2));
      console.log('Duration', manifest.duration);
    } finally {
      enc.stdin.end();
    }
    assert.equal((await done)[0], 0);
  },
  { width: W, height: H, frameRate: 60, timeout: 390000 },
);
