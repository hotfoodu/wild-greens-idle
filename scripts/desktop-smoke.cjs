// Launch the actual main process with a brand new, isolated app-data root.
// No test hooks or test data are bundled in the distribution.
const { app, dialog, BrowserWindow } = require('electron');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict');
const project = path.resolve(process.env.GREEN_PACKAGE || path.resolve(__dirname, '..'));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'WildGreens-QA-'));
app.setPath('appData', temp);
assert.equal(app.getPath('appData'), temp);
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
const results = [],
  errors = [];
const report = () =>
  fs.writeFileSync(
    path.resolve(__dirname, '../reports/desktop.json'),
    JSON.stringify(
      {
        method:
          'Isolated desktop entry, production preload and local protocol. Native file dialogs are stubbed only in this external test process.',
        checks: results,
        errors,
      },
      null,
      2,
    ) + '\n',
  );
const log = (message) => {
  console.log(message);
  results.push(message);
};
const saves = path.join(temp, 'WildGreensIdle', 'saves'),
  slot = (n) => path.join(saves, 'spring-' + n + '.json'),
  sample = path.join(temp, 'save.json'),
  picture = path.join(temp, 'photo.png');
const fail = (e) => {
  console.error('Desktop check failed', e);
  errors.push(e.message);
  report();
  app.exit(1);
};
dialog.showErrorBox = (title, detail) => fail(Error(title + ' ' + detail));
dialog.showSaveDialog = async (win, o) => ({
  canceled: false,
  filePath: o.filters[0].extensions[0] === 'png' ? picture : sample,
});
dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [sample] });
dialog.showMessageBox = async (win, options) => {
  fail(new Error(options.message));
  return { response: 1 };
};
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const timeout = setTimeout(() => fail(Error('Desktop test timed out')), 110000);
app.on('browser-window-created', (_, win) => {
  win.show = () => {};
  const wc = win.webContents;
  wc.setAudioMuted(true);
  wc.setBackgroundThrottling(false);
  const go = (s) => wc.executeJavaScript(s, true);
  const act = async (d) => {
    assert.ok(
      await go(
        `(()=>{const b=[...document.querySelectorAll('${d === 'start' ? '#cover' : documentScope(d)} [data-do="${d}"]')].find(b=>!b.disabled&&b.getClientRects().length);if(!b)return false;b.click();return true})()`,
      ),
      'button ' + d,
    );
  };
  function documentScope(d) {
    return 'body';
  }
  const wait = async (test, ms = 15000) => {
    const end = Date.now() + ms;
    while (!(await go(test))) {
      if (Date.now() > end) throw Error('Timed out at ' + test);
      wc.invalidate();
      await delay(80);
    }
  };
  wc.on('console-message', (e) => {
    if (e.level === 'error' || e.level === 3) {
      errors.push(e.message);
      console.error(e.message);
    }
  });
  wc.once('did-finish-load', async () => {
    try {
      const connect = async () => {
        await go(
          `(async()=>{window.g=(await import('./game.js')).game;await document.fonts.ready;return true;})()`,
        );
        await wait('!!window.greensDesktop && !document.querySelector("#start").disabled');
      };
      await connect();
      assert.equal(wc.getURL(), 'spring://play/index.html');
      assert.ok(
        await go(
          'typeof require==="undefined"&&typeof process==="undefined"&&typeof greensDesktop.getItem==="function"',
        ),
      );
      assert.ok(
        await go(`(()=>{try{greensDesktop.getItem('../wrong');return false;}catch{return true;}})()`),
      );
      assert.ok(await go(`[...document.fonts].some(f=>f.family==='Brush'&&f.status==='loaded')`));
      log('Local-only protocol, bundled font, sandboxed preload and fixed storage keys');
      await act('start');
      await wait('g.playing && g.view.metrics.triangles>100000');
      assert.ok(fs.existsSync(slot(1)) && fs.statSync(slot(1)).size > 5000);
      await act('seek');
      await wait('g.run.s.cut>=1', 28000);
      await act('pause');
      await wait('g.paused');
      const paused = await go('g.run.s.playSeconds');
      await delay(280);
      assert.equal(await go('g.run.s.playSeconds'), paused);
      log('WebGL startup, manual harvest, pause freezes the simulation');
      await act('slots');
      await act('export');
      await wait('g.page==="slots"');
      await delay(280);
      assert.equal(JSON.parse(fs.readFileSync(sample, 'utf8')).save.cut, 1);
      await act('slot:1');
      await wait('g.playing && g.run.s.cut===0 && !g.paused');
      assert.ok(fs.existsSync(slot(2)));
      await act('pause');
      await act('slots');
      await act('import');
      await wait('g.page==="confirm"');
      await act('confirmImport');
      await wait('g.playing && !g.paused && g.run.s.cut===1');
      assert.equal(JSON.parse(fs.readFileSync(slot(2))).cut, 1);
      log('Native export, validated preview and import to an empty second slot');
      await act('pause');
      await act('slots');
      await act('restore');
      await act('confirmRestore');
      await wait('g.playing && !g.paused && g.run.s.cut===0');
      assert.equal(JSON.parse(fs.readFileSync(slot(2))).cut, 0);
      assert.equal(JSON.parse(fs.readFileSync(slot(1))).cut, 1);
      await act('pause');
      await act('slots');
      await act('slot:2');
      await wait('!g.paused&&greensDesktop.getItem("greens-current")==="2"');
      assert.ok(fs.existsSync(slot(3)));
      log('Restore exchanges prior and current progress and all three slots remain distinct');
      await act('pause');
      await act('slots');
      await act('slot:0');
      await wait('!g.paused&&g.run.s.cut===1');
      await act('pause');
      await act('observe');
      await act('snap');
      for (let i = 0; i < 75 && !fs.existsSync(picture); i++) await delay(100);
      assert.ok(fs.statSync(picture).size > 50000);
      assert.equal(fs.readFileSync(picture).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      await act('observe');
      await act('pause');
      await act('title');
      await wait('!g.playing');
      log('Photo mode creates a PNG and returns to the active save');
      await wc.loadURL('spring://play/index.html');
      await connect();
      await act('start');
      await wait('g.playing&&g.run.s.cut===1');
      log('Reload resumes the selected profile with harvested inventory');
      await act('pause');
      await act('title');
      await wait('!g.playing');
      fs.writeFileSync(path.join(saves, 'spring-1.backup.json'), fs.readFileSync(slot(1)));
      fs.writeFileSync(slot(1), '{"incomplete":');
      await wc.loadURL('spring://play/index.html');
      await connect();
      await act('start');
      await wait('g.playing&&g.run.s.cut===1');
      assert.equal(JSON.parse(fs.readFileSync(slot(1))).bag[0].qty, 1);
      log('A truncated primary is repaired from a verified backup');
      assert.ok(
        await go(
          `(async()=>{const a=new Audio('media/trail.ogg');a.muted=true;await a.play();const ok=a.duration>50&&a.duration<60;a.pause();return ok})()`,
        ),
      );
      log('The bundled soundtrack decodes over the local media protocol');
      assert.deepEqual(errors, []);
      report();
      clearTimeout(timeout);
      console.log('PASS');
      app.exit(0);
    } catch (e) {
      fail(e);
    }
  });
});
require(path.join(project, 'desktop/main.cjs'));
