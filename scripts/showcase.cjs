// Capture the actual renderer with normal UI. The progression comes from the
// same walk / forage / cook / shop simulation used by reports/fair.json.
const { stage } = require('./stage.cjs');
const fs = require('node:fs'),
  path = require('node:path');
const output = path.resolve(process.env.GREEN_RELEASE || 'release');
const photos = path.join(output, 'Steam', 'screenshots');
const views = {
  hands: ['first basket', 0.67, 10.53, 0.02, 0.034, -1.4],
  meadow: ['basket 1', -0.64, 7.1, -0.12, 0.043, -2.37],
  village: ['taste 0', 0.67, 10.53, 0.02, 0.034, -1.1],
  stream: ['basket 2', 2.36, -1.48, -0.326, 0.09, -2.685],
  wood: ['scene 2', -13.92, -4.68, 0.159, 0.072, -2.714],
  evening: ['scene 3', -2.19, 5.07, 0.109, 0.113, -0.66],
  harvester: ['tool 5', -2.19, 5.07, -0.12, 0.054, -1.68],
  starlight: ['scene 4', 0.147, 3.722, -0.34, 0.091, -2.43],
  tractor: ['tool 6', 2.36, -1.48, -0.326, 0.09, -2.685, 1],
  oldtown: ['开席', -4.76, 20.85, 0.085, -0.041, -4.34],
};
async function snapshots() {
  const { playFair } = await import('./fair-run.mjs'),
    { stamp } = await import('../dist/festival.js');
  const snaps = {};
  playFair(19731, 'guided', 10800, (event, s) => {
    if (!snaps[event] && !event.startsWith('cook')) {
      const state = structuredClone(s);
      stamp(state);
      snaps[event] = state;
    }
  });
  return snaps;
}
async function setup(env) {
  const { load, start, use, go, delay, act } = env,
    snaps = await snapshots();
  await load(null, { quality: 'high', fps: 60 });
  await start();
  const view = async (name, custom = {}) => {
    const [mark, x, z, heading, pitch, distance, location] = views[name];
    const state = structuredClone(snaps[mark]);
    if (location != null) state.scene = location;
    if (custom.scene !== undefined) state.scene = custom.scene;
    if (custom.tool !== undefined && state.ownedTools.includes(custom.tool)) state.tool = custom.tool;
    await use(
      state,
      { x: custom.x ?? x, z: custom.z ?? z, yaw: custom.yaw ?? -0.38 },
      custom.orbit ?? [heading, pitch, distance],
    );
    await delay(280);
  };
  const dig = async ({ minimum = 1, maximum = 99 } = {}) => {
    const ok = await go(`(()=>{
   const ex=g.run;
   const p=ex.field.map(b=>{
    const w=ex.positions[b.id],v=g.view.project(b.id),d=Math.hypot(w.x-ex.s.player.x,w.z-ex.s.player.z),pack=ex.batchFor(b.id);
    if(!v||!v.visible||pack.length<${minimum}||pack.length>${maximum}||v.y>innerHeight*.8||v.y<innerHeight*.39)return null;
    return {i:b.id,n:pack.length,k:Math.abs(v.x/innerWidth-.395)*5+Math.abs(v.y/innerHeight-.556)*2-.13*pack.length+d*.06};
   }).filter(Boolean).sort((a,b)=>a.k-b.k)[0];
   if(!p)return false;ex.start(p.i);return p;
  })()`);
    if (!ok) await act('seek', 0);
    return ok;
  };
  return { view, dig, snaps };
}
async function capture(env) {
  fs.mkdirSync(photos, { recursive: true });
  const { go, paint, act, delay, wait, root } = env;
  const { view, dig } = await setup(env);
  const save = async (name, ms = 280) => {
    const frame = await paint(ms);
    const dim = frame.getSize();
    if (dim.width !== 1920 || dim.height !== 1080) throw Error('Incorrect 1080p surface');
    fs.writeFileSync(path.join(photos, name + '.png'), frame.toPNG());
    if (process.env.GREEN_PROOF)
      fs.writeFileSync(
        path.join(process.env.GREEN_PROOF, name + '.jpg'),
        frame.resize({ width: 790 }).toJPEG(93),
      );
    console.log(
      name,
      await go('({scene:g.run.s.scene,tool:g.run.s.tool,active:g.run.active.length,coins:g.run.s.coins})'),
    );
  };
  await view('meadow');
  await save('01-south');
  await view('stream');
  await save('02-river');
  await view('wood');
  console.log(await dig());
  await wait('g.run.active.length>0');
  await save('03-bamboo', 618);
  await view('evening');
  await save('04-terrace');
  await view('starlight', { tool: 4 });
  await save('05-fireflies');
  await view('tractor');
  await delay(2550);
  await save('06-tractor');
  await view('oldtown', { tool: 1 });
  await save('07-market');
  await view('village');
  await dig();
  await wait('g.run.active.length>0');
  await save('08-harvest', 830);
  await view('wood');
  await act('village');
  await save('09-orders');
  await act('close');
  await view('harvester');
  await act('shop');
  await save('10-tools');
}
module.exports = { setup, views, snapshots };
if (process.argv[1]?.endsWith('showcase.cjs')) stage(capture, { width: 1920, height: 1080 });
