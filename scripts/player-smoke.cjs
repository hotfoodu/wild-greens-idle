const { stage } = require('./stage.cjs');
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const out = {
  test: 'Real renderer using isolated file storage. Synthetic mouse and keyboard events, standard gamepad stub and controlled progression fixtures. No hardware certification.',
  steps: [],
  layout: [],
  passes: [],
};
const pass = (t) => {
  out.steps.push(t);
  console.log('PASS', t);
};
const delta = (a) => a.eye.map((v, i) => v - a.target[i]);
const diff = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
stage(async ({ root, pkg, c, delay, go, wait, size, key, tap, click, act, load, start, driver, errors }) => {
  await load(null, { quality: 'normal' });
  await start();
  out.device = await driver();
  out.version = JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'), 'utf8')).version;
  console.log(out.device);
  const point = await go('g.view.project(g.run.nearest())');
  click(point.x, point.y);
  await wait('g.run.active.length===1');
  await wait('g.run.s.cut===1');
  assert.equal(await go('g.run.s.bag[0].qty'), 1);
  pass('Mouse pick walks to the intended plant, hand cuts one');
  tap('F', ['shift']);
  await wait('g.run.s.cut>=6', 30000);
  tap('R');
  await wait('g.run.s.coins>0', 9000);
  out.firstSale = await go('({coins:g.run.s.coins,cut:g.run.s.cut,seconds:g.run.s.playSeconds})');
  assert.ok(await go('g.run.near&&!g.run.s.bag.length&&!g.run.active.length'));
  pass('Shift+F chains harvests and R returns to the market and sells');
  await act('village');
  await act('claim:0');
  await act('kitchen');
  await act('cook:0');
  assert.equal(await go('g.run.s.fair.meal?.id'), 0);
  pass('First quest and free tasting');
  tap('F');
  await wait('g.run.timing?.open');
  tap('F');
  await wait('g.run.s.fair.finesse===1');
  await wait('!g.run.active.length');
  pass('A timed second press boosts harvesting');
  tap('G');
  await wait("g.page==='book'");
  await act('model:crop:0');
  await act('forage:0');
  await wait('g.run.aim!==null');
  assert.equal(await go('g.run.field[g.run.aim].type'), 0);
  await wait('!g.run.active.length&&!g.run.path.length');
  pass('Specimen guide selects a matching wild green');
  const camera = () => go('g.view.cameraState');
  const a = await camera();
  c.sendInputEvent({ type: 'mouseDown', x: 512, y: 414, button: 'middle', clickCount: 1 });
  await delay(45);
  for (let i = 1; i <= 8; i++) {
    c.sendInputEvent({
      type: 'mouseMove',
      x: 512 + i * 20,
      y: 414 + i * 3,
      button: 'middle',
      modifiers: ['middleButtonDown'],
    });
    await delay(22);
  }
  c.sendInputEvent({ type: 'mouseUp', x: 672, y: 438, button: 'middle', clickCount: 1 });
  await delay(180);
  const b = await camera();
  key('W');
  await delay(670);
  key('W', 'keyUp');
  await delay(200);
  const d = await camera();
  out.orbit = {
    turn: diff(delta(a), delta(b)),
    walk: diff(b.target, d.target),
    drift: diff(delta(b), delta(d)),
  };
  console.log('Orbit', out.orbit);
  assert.ok(out.orbit.turn > 1 && out.orbit.walk > 0.5 && out.orbit.drift < 0.001);
  pass('Middle drag orbits and walking preserves eye offset');
  tap('Escape');
  await wait("g.page==='pause'");
  const clock = await go('g.run.s.playSeconds');
  await delay(390);
  assert.equal(await go('g.run.s.playSeconds'), clock);
  await act('close');
  pass('Pause freezes the simulation clock');
  await go(
    `window.pad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});true`,
  );
  const press = async (id) => {
    await go('pad.buttons[' + id + '].pressed=true');
    await delay(165);
    await go('pad.buttons[' + id + '].pressed=false');
    await delay(155);
  };
  const gp1 = await camera();
  await go('pad.axes=[.96,0,.8,0];true');
  await delay(490);
  await go('pad.axes=[0,0,0,0];true');
  const gp2 = await camera();
  assert.ok(diff(gp1.target, gp2.target) > 0.4 && diff(delta(gp1), delta(gp2)) > 0.5);
  await press(3);
  await wait("g.page==='shop'");
  await press(1);
  await wait('!g.page');
  await press(13);
  await wait("document.querySelector('#auto').classList.contains('on')");
  await press(1);
  await wait("!document.querySelector('#auto').classList.contains('on')");
  await go('delete navigator.getGamepads');
  pass('Standard gamepad stub handles walking, camera, shop, back and auto toggle');
  await go(`(()=>{
  const s=g.run.s;s.guide={step:4,hidden:true};s.fair.step=4;s.fair.sales=5;s.fair.tasting=[0,1,0,0,0];s.fair.meal=null;s.cut=179;s.coins=259387;s.earned=289500;s.fair.energy[0]=12;
  window.conflicts=()=>{
   const ids=['.top-left','.top-right','#tasks','#beat','#action-info','.work-strip','#hotbar','#buffs','#bag','.right-dock','#stick'],rects=ids.map(id=>document.querySelector(id).getBoundingClientRect()),bad=[];
   for(let i=0;i<rects.length;i++){
    const p=rects[i];if(!p.height||!p.width)continue;
    if(p.left<-.1||p.right>innerWidth+.1||p.top<-.1||p.bottom>innerHeight+.1)bad.push(ids[i]+' outside');
    for(let j=i+1;j<rects.length;j++){
     const q=rects[j];
     if(Math.min(q.right,p.right)>Math.max(q.left,p.left)+2&&Math.min(q.bottom,p.bottom)>Math.max(q.top,p.top)+2)bad.push([ids[i],ids[j]]);
    }
   }
   return bad;
  };
  return true;
 })()`);
  await act('auto');
  for (const [x, y, scale] of [
    [1366, 768, 100],
    [1280, 800, 120],
    [960, 540, 100],
    [880, 540, 120],
    [844, 390, 100],
    [640, 360, 100],
    [390, 844, 100],
    [320, 640, 120],
    [360, 720, 120],
    [414, 896, 120],
    [768, 1024, 100],
    [1920, 1080, 100],
  ]) {
    await size(x, y);
    await go("document.documentElement.style.setProperty('--scale','" + scale / 100 + "');true");
    await wait('g.run.active.length>0&&g.run.timing?.work<.85');
    await delay(110);
    const violations = await go('conflicts()');
    if (violations.length) console.error(x, y, violations);
    out.layout.push({ x, y, scale, violations });
  }
  tap('X');
  await delay(220);
  await size(1366, 768);
  await go(
    `(()=>{const s=g.run.s;s.ownedScenes=[0,1,2,3,4];s.ownedTools=[0,1,2,3,4,5,6];s.levels={...s.levels,helper:4,sheep:3,drone:2};s.fair.step=10;return true})()`,
  );
  for (let pass = 0; pass < 4; pass++) {
    const sceneStats = [];
    for (let scene = 0; scene < 5; scene++) {
      await go(`g.run.s.tool=${[1, 6, 2, 5, 4][scene]};g.run.travel(${scene});true`);
      await delay(240);
      const m = await go('g.view.metrics');
      sceneStats.push({
        scene,
        calls: m.calls,
        triangles: m.triangles,
        geometries: m.geometries,
        textures: m.textures,
      });
      if (pass === 0 && scene === 0) {
        for (const quality of ['low', 'high', 'normal']) {
          await go(`g.settings.quality='${quality}';g.view.configure(g.settings);true`);
          await delay(230);
          out[quality] = await go(
            `(async()=>{let a=[],v=g.view.metrics.frame,prev=performance.now();for(let i=0;i<46;){await new Promise(requestAnimationFrame);if(g.view.metrics.frame!==v){let now=performance.now();a.push(now-prev);prev=now;v=g.view.metrics.frame;i++;}}a=a.slice(4).sort((a,b)=>a-b);return {medianMs:+a[21].toFixed(1),p95Ms:+a[39].toFixed(1),frames:a.length,width:document.getElementById('field').width}})()`,
          );
        }
      }
    }
    out.passes.push(sceneStats);
    console.log(
      'Pass',
      pass,
      sceneStats.map((i) => i.geometries),
    );
  }
  const pre = out.passes.at(-2),
    post = out.passes.at(-1);
  out.errors = errors;
  const report = () =>
    fs.writeFileSync(path.join(root, 'reports/player.json'), JSON.stringify(out, null, 2) + '\n');
  report();
  assert.ok(post.every((m, i) => m.geometries <= pre[i].geometries + 2 && m.textures <= pre[i].textures + 1));
  pass('Twenty map visits, stable final geometry and texture counts across repeated loops');
  assert.equal(out.layout.filter((r) => r.violations.length).length, 0);
  pass('12 HUD layouts fit incl. 120% text, touch controls and quick actions');
  report();
});
