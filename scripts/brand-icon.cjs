// Build the Windows icon from the same hand-painted backpack the player sees.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const base = path.resolve(__dirname, '..');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'greens-icon-')));
app
  .whenReady()
  .then(async () => {
    const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true } });
    await w.loadFile(path.join(base, 'dist', 'index.html'));
    w.webContents.setAudioMuted(true);
    const sizes = [16, 24, 32, 48, 64, 128, 256];
    const out = await w.webContents.executeJavaScript(`(async()=>{
 const icon=new Image();icon.src='media/keepsakes.webp';await icon.decode();
 const result=[];
 for(const n of ${JSON.stringify(sizes)}){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=n;const ctx=canvas.getContext('2d');
  ctx.scale(n/256,n/256);ctx.imageSmoothingQuality='high';
  ctx.fillStyle='#0f624f';ctx.beginPath();ctx.roundRect(5,5,246,246,69);ctx.fill();
  ctx.lineWidth=8;ctx.strokeStyle='#ffe7a0';ctx.stroke();
  ctx.save();ctx.clip();
  const side=icon.width/4;
  ctx.drawImage(icon,side*.012,side*.012,side*.976,side*.976,1,0,254,254);
  ctx.restore();result.push(canvas.toDataURL().split(',')[1]);
 }
 return result;
 })()`);
    const pngs = out.map((x) => Buffer.from(x, 'base64')),
      header = Buffer.alloc(6 + 16 * pngs.length);
    let offset = header.length;
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(pngs.length, 4);
    pngs.forEach((p, i) => {
      const j = 6 + 16 * i;
      header[j] = header[j + 1] = sizes[i] % 256;
      header.writeUInt16LE(1, j + 4);
      header.writeUInt16LE(32, j + 6);
      header.writeUInt32LE(p.length, j + 8);
      header.writeUInt32LE(offset, j + 12);
      offset += p.length;
    });
    fs.writeFileSync(path.join(base, 'desktop/app.ico'), Buffer.concat([header, ...pngs]));
    fs.writeFileSync(path.join(base, 'dist/media/app.png'), pngs.at(-1));
    w.destroy();
    app.quit();
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
