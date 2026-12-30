// Isolated test and media harness. Never bundled in the game.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const root = path.resolve(__dirname, '..');
const pkg = process.env.GREEN_PACKAGE || root;
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'spring-stage-'));
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
app.setPath('userData', data);
app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-background-timer-throttling');
async function stage(job, { width = 1366, height = 768, frameRate = 60, timeout = 200000 } = {}) {
  const errors = [];
  let last = null,
    seq = 0;
  const stop = setTimeout(() => {
    console.error('Stage timed out');
    app.exit(1);
  }, timeout);
  const cleanup = () => {
    try {
      fs.rmSync(data, { force: true, recursive: true, maxRetries: 2 });
    } catch {}
  };
  app.once('quit', cleanup);
  await app.whenReady();
  const w = new BrowserWindow({
    show: false,
    width,
    height,
    useContentSize: true,
    backgroundColor: '#154b40',
    webPreferences: {
      offscreen: true,
      backgroundThrottling: false,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  w.setMenu(null);
  w.setContentSize(width, height);
  const c = w.webContents;
  c.setAudioMuted(true);
  c.setFrameRate(frameRate);
  c.on('paint', (_, rect, img) => {
    last = img;
    seq++;
  });
  c.on('console-message', (e) => {
    if (e.level === 'error' || e.level === 3) {
      errors.push(e.message);
      console.error(e.message);
    }
  });
  c.on('render-process-gone', (_, d) => {
    console.error('Renderer gone', d.reason);
    app.exit(1);
  });
  const go = (s) => c.executeJavaScript(s, true);
  const wait = async (expr, ms = 10000) => {
    const end = Date.now() + ms;
    while (!(await go(expr))) {
      if (Date.now() > end) throw Error('Timed out at ' + expr);
      await delay(42);
    }
  };
  const paint = async (ms = 0) => {
    if (ms) await delay(ms);
    const before = seq;
    const at = Date.now();
    c.invalidate();
    while (!last || seq <= before) {
      if (Date.now() - at > 2000) {
        if (last) break;
        throw Error('No painted frame');
      }
      await delay(10);
    }
    return last;
  };
  const size = async (x, y) => {
    w.setContentSize(x, y);
    await wait(`innerWidth===${x}&&innerHeight===${y}`);
    await delay(200);
  };
  const key = (keyCode, type = 'keyDown', modifiers = []) => c.sendInputEvent({ type, keyCode, modifiers });
  const tap = (k, mods = []) => {
    key(k, 'keyDown', mods);
    key(k, 'keyUp', mods);
  };
  const click = (x, y) => {
    for (const type of ['mouseDown', 'mouseUp'])
      c.sendInputEvent({ type, x: Math.round(x), y: Math.round(y), button: 'left', clickCount: 1 });
  };
  const act = async (code, pause = 130) => {
    const ok = await go(`(()=>{
   const root=document.querySelector('#modal')?.getClientRects().length?document.querySelector('#modal'):document;
   const b=[...root.querySelectorAll('[data-do="${code}"]:not(:disabled)')].find(b=>b.getClientRects().length);
   if(!b)return false;b.click();return true;
  })()`);
    if (!ok) throw Error('Inactive button ' + code + ' page ' + (await go('g.page')));
    if (pause) await delay(pause);
  };
  const load = async (state = null, options = {}) => {
    const file = path.join(pkg, 'dist', 'index.html');
    if (!c.getURL()) await w.loadFile(file);
    await go(
      `localStorage.clear();localStorage.setItem("greens-options",JSON.stringify(${JSON.stringify({ autoPause: false, ...options })}));${state ? 'localStorage.setItem("wild-greens-v1",JSON.stringify(' + JSON.stringify(state) + '));' : ''}true`,
    );
    await w.loadFile(file);
    await go(
      `(async()=>{window.g=(await import('./game.js')).game;await document.fonts.ready;return true})()`,
    );
    await wait('!document.getElementById("start").disabled');
  };
  const start = async () => {
    await act('start');
    await wait('g.playing||!document.getElementById("bootError").hidden', 17000);
    if (!(await go('g.playing'))) throw Error(await go('document.getElementById("errorText").textContent'));
    await delay(420);
  };
  const use = async (state, p, orbit = [0, 0, 0]) => {
    if (await go('!!g.page')) await act('close');
    await go(`(async()=>{
   const s=g.run.s;g.run.cancel();
   const {regrow}=await import('./engine.js');
   Object.assign(s,${JSON.stringify(state)});
   s.guide={step:4,hidden:true};
   Object.assign(s.player,${JSON.stringify(p || {})});
   g.run.load();regrow(s,180);
   g.view.load(s.scene,g.run.positions);g.view.reset();
   document.getElementById('notice').replaceChildren();return true;
  })()`);
    await delay(300);
    await go(`g.view.orbit(...${JSON.stringify(orbit)})`);
    await delay(220);
  };
  const driver = async () =>
    go(
      `(()=>{const gl=document.querySelector('#field').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return {webgl:gl.getParameter(gl.VERSION),device:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable'}})()`,
    );
  try {
    await job({
      app,
      root,
      pkg,
      data,
      c,
      delay,
      errors,
      go,
      wait,
      paint,
      size,
      key,
      tap,
      click,
      act,
      load,
      start,
      use,
      driver,
      get frame() {
        return last;
      },
      get seq() {
        return seq;
      },
    });
    if (errors.length) throw Error('Renderer errors ' + errors.length);
    clearTimeout(stop);
    w.destroy();
    app.quit();
  } catch (e) {
    console.error(e);
    w.destroy();
    clearTimeout(stop);
    app.exit(1);
  }
}
module.exports = { stage, root, delay };
