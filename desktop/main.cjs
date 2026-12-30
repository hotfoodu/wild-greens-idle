const { app, BrowserWindow, session, Menu, protocol, dialog, ipcMain } = require('electron');
const path = require('node:path'),
  fs = require('node:fs');
const { atomic, profile, read, serve, saveLimit } = require('./files.cjs');
const START = 'spring://play/index.html',
  ROOT = path.resolve(__dirname, '../dist');
const title = '野菜割不完 · 春山赴集';
const base = path.join(app.getPath('appData'), 'WildGreensIdle');
fs.mkdirSync(base, { recursive: true });
app.setPath('userData', base);
app.setAppUserModelId('WildGreensIdle.Spring');
protocol.registerSchemesAsPrivileged([
  { scheme: 'spring', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);
function boot() {
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }
  let win,
    allowExit = false,
    opening = false;
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.on('window-all-closed', () => app.quit());
  app
    .whenReady()
    .then(async () => {
      const disk = profile(path.join(base, 'saves')),
        prefs = session.defaultSession;
      protocol.handle('spring', (request) => serve(request, ROOT));
      prefs.setPermissionCheckHandler(() => false);
      prefs.setPermissionRequestHandler((_window, _permission, answer) => answer(false));
      prefs.webRequest.onBeforeRequest(
        { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
        (_, reply) => reply({ cancel: true }),
      );
      prefs.on('will-download', (e) => e.preventDefault());
      Menu.setApplicationMenu(null);
      win = new BrowserWindow({
        title,
        icon: path.join(__dirname, 'app.ico'),
        width: 1440,
        height: 850,
        minWidth: 880,
        minHeight: 540,
        show: false,
        backgroundColor: '#16483e',
        autoHideMenuBar: true,
        webPreferences: {
          sandbox: true,
          nodeIntegration: false,
          contextIsolation: true,
          webSecurity: true,
          webviewTag: false,
          devTools: false,
          preload: path.join(__dirname, 'preload.cjs'),
          spellcheck: false,
          allowRunningInsecureContent: false,
        },
      });
      const web = win.webContents;
      function authorized(event) {
        return (
          !win.isDestroyed() &&
          event.sender === web &&
          event.senderFrame === web.mainFrame &&
          event.senderFrame.url === START
        );
      }
      for (const action of ['get', 'set']) {
        ipcMain.on('profile:' + action, (event, key, raw) => {
          if (!authorized(event)) {
            event.returnValue = { ok: false };
            return;
          }
          try {
            const value = action === 'get' ? disk.getItem(key) : disk.setItem(key, raw);
            event.returnValue = { ok: true, value };
          } catch {
            event.returnValue = {
              ok: false,
              error: '无法' + (action === 'get' ? '读取' : '保存') + '本机存档。请检查存储空间和文件权限。',
            };
          }
        });
      }
      function bind(name, fn) {
        ipcMain.handle(name, async (event, value) => {
          if (!authorized(event)) return false;
          return fn(value);
        });
      }
      function fileDialog(fn) {
        return async (value) => {
          if (opening) return false;
          opening = true;
          try {
            return await fn(value);
          } catch {
            await dialog.showMessageBox(win, {
              type: 'error',
              message: '无法完成文件操作',
              detail: '请选择有效的文件和可写入的位置。',
            });
            return false;
          } finally {
            opening = false;
          }
        };
      }
      bind('game:fullscreen', () => {
        win.setFullScreen(!win.isFullScreen());
        return true;
      });
      bind('game:quit', () => {
        allowExit = true;
        win.close();
        return true;
      });
      bind(
        'file:import',
        fileDialog(async () => {
          const r = await dialog.showOpenDialog(win, {
            title: '选择野菜割不完存档',
            properties: ['openFile'],
            filters: [{ name: '游戏存档', extensions: ['json'] }],
          });
          if (r.canceled) return null;
          return read(r.filePaths[0]);
        }),
      );
      async function writeAs(kind, extension, data) {
        const r = await dialog.showSaveDialog(win, {
          title: '保存' + kind,
          defaultPath: path.join(
            app.getPath(extension === 'png' ? 'pictures' : 'documents'),
            '春山-' + kind + '-' + Date.now() + '.' + extension,
          ),
          filters: [{ name: kind, extensions: [extension] }],
        });
        if (r.canceled) return false;
        if (path.extname(r.filePath).toLowerCase() !== '.' + extension) throw Error('扩展名不符');
        atomic(r.filePath, data);
        return true;
      }
      bind(
        'file:export',
        fileDialog((raw) => {
          if (
            typeof raw !== 'string' ||
            Buffer.byteLength(raw) > saveLimit ||
            JSON.parse(raw).title !== 'wild-greens-idle'
          )
            throw Error('无效的存档');
          return writeAs('存档', 'json', raw);
        }),
      );
      bind(
        'file:picture',
        fileDialog((data) => {
          if (
            !(data instanceof Uint8Array) ||
            data.length > 96 * 1024 * 1024 ||
            Buffer.from(data.subarray(0, 8)).toString('hex') !== '89504e470d0a1a0a'
          )
            throw Error('无效的图片');
          return writeAs('照片', 'png', data);
        }),
      );
      web.setWindowOpenHandler(() => ({ action: 'deny' }));
      for (const type of ['will-navigate', 'will-redirect', 'will-attach-webview', 'will-frame-navigate'])
        web.on(type, (e) => e.preventDefault());
      web.on('will-prevent-unload', (event) => {
        if (
          allowExit ||
          dialog.showMessageBoxSync(win, {
            type: 'warning',
            message: '本次进度还没有成功保存。',
            detail: '可以返回游戏，先在存档管理中导出进度。',
            buttons: ['返回游戏', '仍然退出'],
            cancelId: 0,
            defaultId: 0,
          }) === 1
        )
          event.preventDefault();
      });
      let recovering = false;
      web.on('render-process-gone', async (_, info) => {
        if (recovering || allowExit || win.isDestroyed() || info.reason === 'clean-exit') return;
        recovering = true;
        const r = await dialog.showMessageBox(win, {
          type: 'warning',
          message: '画面意外中断',
          detail: '可回到标题，从最近一次自动存档继续。',
          buttons: ['重新载入', '退出'],
          cancelId: 1,
        });
        if (r.response === 0) {
          await win.loadURL(START);
          recovering = false;
        } else app.exit(1);
      });
      win.once('ready-to-show', () => win.show());
      await win.loadURL(START);
    })
    .catch((e) => {
      dialog.showErrorBox(title, '启动失败。请检查游戏文件是否完整。\n' + e.message);
      app.exit(1);
    });
}
boot();
