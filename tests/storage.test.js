import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { saves, decode, encode, readSettings, SAVE_KEY } from '../dist/storage.js';
import { freshState, ensureField, harvest, prestige, bagCount } from '../dist/engine.js';
import { profile, route, serve } from '../desktop/files.cjs';
import { restoreAlbum, validThumb } from '../dist/wildlife.js';
function memory() {
  const map = new Map();
  return {
    map,
    getItem(k) {
      return map.get(k) ?? null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
  };
}
const expedition = () => {
  const s = freshState();
  ensureField(s);
  return s;
};

test('slots remain independent and the selected slot reopens after a process restart', () => {
  const disk = memory(),
    store = saves(disk);
  for (let i = 0; i < 3; i++) {
    const s = store.select(i);
    assert.equal(s.coins, 0);
    s.coins = 71 + i;
    assert.ok(store.write(s));
  }
  const reopened = saves(disk);
  assert.equal(reopened.slot, 2);
  for (let i = 0; i < 3; i++) assert.equal(reopened.get(i).coins, 71 + i);
  assert.throws(() => reopened.select(3));
  assert.equal(reopened.slot, 2);
});
test('failed, oversized and structurally invalid imports leave primary and backup bytes untouched', () => {
  const mem = memory(),
    store = saves(mem),
    state = expedition();
  harvest(state, 0, 1);
  assert.equal(store.write(state), true);
  assert.equal(store.write(state), true);
  const before = [...mem.map];
  const corrupt = [
    '[',
    '{}',
    'x'.repeat(1024 * 1024 + 1),
    JSON.stringify({ title: 'wild-greens-idle', format: 2, save: state }),
  ];
  for (const patch of [
    { version: 5 },
    { debug: true },
    { coins: -1 },
    { bag: {} },
    { ownedTools: [1] },
    { tool: 10 },
    { ownedScenes: [0, 0] },
    { fields: { 0: [{ type: 1, growth: 2 }] } },
    { fair: { step: 6, pantry: [] } },
    { savedAt: -1 },
    { season: 0 },
    { bag: [{ ...state.bag[0], qty: 19 }] },
    { bag: [{ ...state.bag[0], origin: 4 }] },
  ])
    corrupt.push(encode({ ...state, ...patch }));
  for (const raw of corrupt) {
    assert.throws(() => store.replace(raw));
    assert.deepEqual([...mem.map], before);
  }
});
test('backup rotation, a corrupt primary and a manual exchange all preserve the last good save', () => {
  const mem = memory(),
    store = saves(mem),
    s = expedition();
  s.coins = 87;
  store.write(s);
  s.coins = 201;
  store.write(s);
  assert.equal(store.info().backup.coins, 87);
  mem.map.set(SAVE_KEY, '{bad');
  assert.equal(store.get().coins, 87);
  assert.match(store.warning, /恢复/);
  assert.ok(store.write(store.get()));
  assert.equal(store.info().current.coins, 87);
  s.coins = 483;
  store.replace(encode(s));
  assert.equal(store.back().coins, 87);
  assert.equal(store.back().coins, 483);
  mem.map.set(SAVE_KEY, '{bad');
  mem.map.set(SAVE_KEY + '.bak', '{also bad');
  assert.throws(() => store.select(0));
  assert.equal(store.write(s), false);
  assert.equal(mem.getItem(SAVE_KEY), '{bad');
  store.select(2);
  assert.ok(store.write(s));
});
test('read failures and full disks do not turn a broken profile into a fresh one', () => {
  const broken = saves({
    getItem() {
      throw Error('offline');
    },
    setItem() {
      assert.fail('Original must not be overwritten');
    },
  });
  assert.throws(() => broken.get());
  assert.equal(broken.write(expedition()), false);
  const mem = memory(),
    store = saves(mem),
    s = expedition();
  store.write(s);
  const old = mem.getItem(SAVE_KEY);
  mem.setItem = () => {
    throw Object.assign(Error(), { name: 'QuotaExceededError' });
  };
  assert.equal(store.write(s), false);
  assert.match(store.warning, /空间/);
  assert.equal(mem.getItem(SAVE_KEY), old);
});
test('version 1-3 data upgrades forward with an explicit crop origin and all unfinished progress', () => {
  for (const version of [1, 2, 3]) {
    const s = expedition();
    s.version = version;
    delete s.fair;
    s.coins = 120;
    s.fields[0][0].work = 0.42;
    s.bag = [{ type: 0, quality: 1, qty: 3, unitValue: 10 }];
    const copy = decode(JSON.stringify(s));
    assert.equal(copy.version, 4);
    assert.equal(copy.coins, 120);
    assert.equal(copy.fair.step, 0);
    if (version >= 2) assert.equal(copy.fields[0][0].work, 0.42);
    if (version >= 3) {
      assert.equal(bagCount(copy), 3);
      assert.equal(copy.bag[0].origin, 0);
    }
    assert.doesNotThrow(() => decode(encode(copy)));
  }
});
test('test accounts cannot write to real save slots or import them', () => {
  const mem = memory(),
    dev = saves(mem, true),
    prod = saves(mem),
    s = dev.get();
  assert.equal(s.debug, true);
  assert.equal(prod.write(s), false);
  assert.equal(dev.write(s), true);
  assert.equal(prod.info().empty, true);
  assert.throws(() => prod.replace(encode(s)));
  assert.equal(dev.write(prod.get()), false);
});
test('invalid preferences fall back without affecting valid settings', () => {
  const mem = memory();
  mem.setItem(
    'greens-options',
    JSON.stringify({
      music: 123,
      effects: -33,
      quality: 'ultra',
      muted: 'false',
      sensitivity: 24,
      scale: 280,
      fps: 30,
    }),
  );
  const prefs = readSettings(mem);
  assert.equal(prefs.fps, 30);
  assert.equal(prefs.quality, 'normal');
  assert.equal(prefs.scale, 100);
  assert.equal(prefs.music, 100);
  assert.equal(prefs.effects, 0);
  assert.equal(prefs.muted, false);
  assert.equal(prefs.sensitivity, 30);
});
test('small album images remain data-only and external URLs never reach the renderer', () => {
  const src = [
    { image: 'https://example.org/sample.webp', season: 1 },
    { image: 'data:image/webp;base64,UklGRx==', season: 1 },
  ];
  assert.deepEqual(restoreAlbum(src), Array(5).fill(null));
  assert.equal(validThumb('data:image/webp;base64,UklGR' + 'a'.repeat(89000)), false);
  const s = expedition();
  s.fair.album = src;
  const n = decode(encode(s));
  assert.equal(n.fair.album.filter(Boolean).length, 0);
});
test('desktop file writes are complete and restricted to game keys', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'wg-profile-'));
  try {
    const disk = profile(dir),
      store = saves(disk),
      s = expedition();
    assert.ok(store.write(s));
    s.coins = 100;
    assert.ok(store.write(s));
    assert.equal(JSON.parse(readFileSync(path.join(dir, 'spring-1.json'), 'utf8')).coins, 100);
    assert.deepEqual(readdirSync(dir).sort(), ['spring-1.backup.json', 'spring-1.json']);
    assert.throws(() => disk.getItem('unknown'));
    assert.throws(() => disk.setItem('greens-current', '3'));
    assert.throws(() => disk.setItem(SAVE_KEY, '[]'));
    assert.throws(() => disk.setItem(SAVE_KEY, '{'));
    assert.equal(store.get().coins, 100);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test('offline protocol serves local module and audio byte ranges and rejects unrelated content', async () => {
  const dist = path.resolve('dist'),
    url = 'spring://play/media/trail.ogg';
  const request = (href, init) => serve(new Request(href, init), dist);
  const page = await request('spring://play/');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('Content-Type'), /text\/html/);
  const part = await request(url, { headers: { range: 'bytes=0-3' } });
  assert.equal(part.status, 206);
  assert.equal(await part.text(), 'OggS');
  assert.equal((await request(url, { headers: { range: 'bytes=6-4' } })).status, 416);
  assert.equal((await request(url, { method: 'HEAD' })).headers.get('Content-Type'), 'audio/ogg');
  assert.equal((await request(url, { method: 'POST' })).status, 404);
  assert.equal(route('spring://play/desktop/main.cjs'), null);
  assert.equal(route('https://example.com/'), null);
  assert.equal(route('spring://elsewhere/index.html'), null);
  assert.equal(route('spring://play/save.json'), null);
});
