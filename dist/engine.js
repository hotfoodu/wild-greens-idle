import { charm, trailProgress } from './trails.js';
import { restoreFair, settleBasket, digFactor, handValue, recordManual, advanceBuffs } from './festival.js';
export const PLANT_COUNT = 128;
export const CROPS = [
  {
    name: '荠菜',
    latin: 'Capsella',
    value: 6,
    dig: 2.4,
    regen: 45,
    color: '#568d51',
    unlock: 0,
    desc: '贴着泥土舒展的锯齿叶，春天的第一份收获。',
  },
  {
    name: '马齿苋',
    latin: 'Portulaca',
    value: 12,
    dig: 3.6,
    regen: 65,
    color: '#7a9e56',
    unlock: 180,
    desc: '微红的茎与肉乎乎的叶片，需要完整挖出根。',
  },
  {
    name: '蒲公英',
    latin: 'Taraxacum',
    value: 22,
    dig: 5,
    regen: 85,
    color: '#d2b346',
    unlock: 500,
    desc: '收获后让附近三株野菜增加 20% 生长进度。',
  },
  {
    name: '野薄荷',
    latin: 'Mentha',
    value: 38,
    dig: 6.5,
    regen: 110,
    color: '#548c83',
    unlock: 1200,
    desc: '成对的带齿叶片，藏着溪畔的清凉香气。',
  },
  {
    name: '发光荠菜',
    latin: 'Capsella lucens',
    value: 115,
    dig: 9,
    regen: 150,
    color: '#b4a145',
    unlock: 16000,
    desc: '月色下微微发亮，优秀品质的叶片格外舒展。',
  },
  {
    name: '三叶草',
    latin: 'Trifolium',
    value: 9,
    dig: 2.8,
    regen: 55,
    color: '#76a15a',
    unlock: 70,
    desc: '三个心形小叶簇成一丛，幸运藏在田埂上。',
  },
  {
    name: '车前草',
    latin: 'Plantago',
    value: 18,
    dig: 4.2,
    regen: 75,
    color: '#759956',
    unlock: 350,
    desc: '宽大的弧形叶片和细长花穗，喜欢路边阳光。',
  },
  {
    name: '野葱',
    latin: 'Allium',
    value: 30,
    dig: 4.8,
    regen: 95,
    color: '#689567',
    unlock: 900,
    desc: '细长的管状叶，根部藏着小小白鳞茎。',
  },
  {
    name: '蕨菜',
    latin: 'Pteridium',
    value: 55,
    dig: 6,
    regen: 120,
    color: '#6c9b70',
    unlock: 2600,
    desc: '从蜷曲嫩芽长成羽毛般的叶，偏爱竹林薄雾。',
  },
  {
    name: '野苋菜',
    latin: 'Amaranthus',
    value: 72,
    dig: 7,
    regen: 135,
    color: '#9b7971',
    unlock: 6000,
    desc: '带一抹紫红的叶，给山野添些温柔颜色。',
  },
  {
    name: '香椿芽',
    latin: 'Toona',
    value: 100,
    dig: 8,
    regen: 155,
    color: '#ad8e69',
    unlock: 10000,
    desc: '小小木质枝条上，红褐嫩叶像羽毛展开。',
  },
  {
    name: '林间蘑菇',
    latin: 'Agaricus',
    value: 150,
    dig: 9,
    regen: 175,
    color: '#bfa784',
    unlock: 24000,
    desc: '圆润菌盖、细细菌褶，一簇林下的小伞。',
  },
];
export const QUALITIES = [
  { name: '普通', star: '', value: 1, scale: 1, color: '#769457' },
  { name: '银星', star: '☆', value: 1.6, scale: 1.24, color: '#c8d9df' },
  { name: '金星', star: '★', value: 2.5, scale: 1.52, color: '#efd17a' },
];
export const TOOLS = [
  {
    name: '徒手挖取',
    cost: 0,
    count: 1,
    speed: 1,
    reach: 1.8,
    icon: 'hand',
    desc: '蹲下身，用双手慢慢松土，一次一株。',
  },
  {
    name: '木柄小铲',
    cost: 120,
    count: 2,
    speed: 1.12,
    reach: 2.5,
    icon: 'shovel',
    desc: '轻巧小铲，同时照顾身旁两株。',
  },
  {
    name: '短柄锄头',
    cost: 850,
    count: 3,
    speed: 1.28,
    reach: 3.1,
    icon: 'hoe',
    desc: '松开一小片土，三株一起进入背篓。',
  },
  {
    name: '弧刃镰刀',
    cost: 4500,
    count: 5,
    speed: 1.5,
    reach: 3.9,
    icon: 'sickle',
    desc: '顺着草丛轻轻一带，收下五株春天。',
  },
  {
    name: '双刃长镰',
    cost: 19000,
    count: 8,
    speed: 1.8,
    reach: 4.8,
    icon: 'scythe',
    desc: '长柄扩大采集范围，八株同时收获。',
  },
  {
    name: '手推割草机',
    cost: 70000,
    count: 12,
    speed: 2.15,
    reach: 5.7,
    icon: 'mower',
    desc: '推着田野小机器，在菜丛间慢慢穿行。',
  },
  {
    name: '田野收割车',
    cost: 220000,
    count: 18,
    speed: 2.6,
    reach: 6.8,
    icon: 'tractor',
    desc: '十八株一起收获，满筐后记得回集市。',
  },
];
export const SCENES = [
  {
    name: '青山村南坡',
    short: '南坡',
    cost: 0,
    bonus: 1,
    hardness: 1,
    crops: [0, 5, 1, 6, 2],
    weather: '晴空 · 微风',
    subtitle: '炊烟升起的地方，一切从这里开始。',
    palette: ['#d9e9df', '#f4edcc', '#c5d396', '#809b65', '#abc780', '#c3d79a'],
    land: 'south',
  },
  {
    name: '溪畔花甸',
    short: '溪畔',
    cost: 1200,
    bonus: 1.3,
    hardness: 1.05,
    crops: [0, 5, 6, 2, 7, 3],
    weather: '水光 · 花香',
    subtitle: '沿着清澈的小溪，寻找薄荷的香气。',
    palette: ['#d7ebed', '#eef5df', '#b3d8c5', '#6caaa1', '#a4c7a0', '#c2dbad'],
    land: 'river',
  },
  {
    name: '雾隐竹林',
    short: '竹林',
    cost: 6000,
    bonus: 1.7,
    hardness: 1.12,
    crops: [1, 6, 7, 3, 8, 11],
    weather: '薄雾 · 竹风',
    subtitle: '走进竹影深处，让时间再慢一点。',
    palette: ['#b6d1cb', '#e4e9cf', '#9bbcaf', '#508c7d', '#85af8c', '#b6cba2'],
    land: 'bamboo',
  },
  {
    name: '落霞梯田',
    short: '梯田',
    cost: 22000,
    bonus: 2.3,
    hardness: 1.22,
    crops: [2, 7, 8, 9, 10, 4],
    weather: '晚霞 · 山岚',
    subtitle: '夕阳落在层层田埂上，金色叶片正发亮。',
    palette: ['#dbb6ac', '#f7dfb1', '#c6b3a0', '#918c77', '#b2ad73', '#d5c58d'],
    land: 'terrace',
  },
  {
    name: '萤火秘境',
    short: '秘境',
    cost: 70000,
    bonus: 3.2,
    hardness: 1.35,
    crops: [3, 8, 9, 10, 4, 11],
    weather: '星夜 · 萤火',
    subtitle: '越过月光与星河，遇见野菜的另一面。',
    palette: ['#182c42', '#526c74', '#3d6470', '#234e54', '#447c67', '#739a7c'],
    land: 'night',
  },
];
export const UPGRADES = {
  soil: { name: '照料田野', base: 100, factor: 2, max: 5 },
  basket: { name: '扩充背篓', base: 80, factor: 2.5, max: 5 },
  helper: { name: '挖菜阿姨', base: 400, factor: 2.2, max: 4 },
  sheep: { name: '田间小羊', base: 1800, factor: 2.4, max: 3 },
  drone: { name: '收菜无人机', base: 7000, factor: 2.6, max: 2 },
};
export function freshState() {
  return {
    version: 4,
    fair: restoreFair(),
    coins: 0,
    earned: 0,
    total: 0,
    cut: 0,
    spring: 0,
    season: 1,
    tool: 0,
    ownedTools: [0],
    scene: 0,
    ownedScenes: [0],
    fields: {},
    levels: Object.fromEntries(Object.keys(UPGRADES).map((k) => [k, 0])),
    bag: [],
    player: { x: 0.67, z: 10.53, yaw: -0.5 },
    rng: 19731,
    playSeconds: 0,
    completedAt: null,
    qualityCounts: [0, 0, 0],
    found: [],
    counts: CROPS.map(() => 0),
    sound: false,
    debug: false,
    savedAt: Date.now(),
  };
}
export const toolOf = (s) => TOOLS[s.tool] || TOOLS[0];
export const sceneOf = (s) => SCENES[s.scene] || SCENES[0];
export function price(s, key) {
  const u = UPGRADES[key];
  return !u || s.levels[key] >= u.max ? Infinity : Math.ceil(u.base * u.factor ** s.levels[key]);
}
export function buy(s, key) {
  const p = price(s, key);
  if (!Number.isFinite(p) || s.coins < p) return false;
  s.coins -= p;
  s.levels[key]++;
  return true;
}
export function buyTool(s, id) {
  if (!Number.isInteger(id) || !TOOLS[id]) return false;
  if (s.ownedTools.includes(id)) {
    s.tool = id;
    return true;
  }
  if (!s.ownedTools.includes(id - 1) || s.coins < TOOLS[id].cost) return false;
  s.coins -= TOOLS[id].cost;
  s.ownedTools.push(id);
  s.tool = id;
  return true;
}
export function unlockScene(s, id) {
  if (!Number.isInteger(id) || !SCENES[id]) return false;
  if (!s.ownedScenes.includes(id)) {
    if (s.coins < SCENES[id].cost) return false;
    s.coins -= SCENES[id].cost;
    s.ownedScenes.push(id);
  }
  s.scene = id;
  return true;
}
export const multiplier = (s) => (1 + s.spring * 0.1) * sceneOf(s).bonus;
export const capacity = (s) => 18 + s.levels.basket * 18 + s.levels.basket ** 2 * 3;
export const bagCount = (s) => s.bag.reduce((a, b) => a + b.qty, 0);
export const bagValue = (s) => s.bag.reduce((a, b) => a + b.qty * b.unitValue, 0);
export function qualityOdds(s) {
  return { gold: 0.025 + s.levels.soil * 0.023, silver: 0.12 + s.levels.soil * 0.032 };
}
export function random(s) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}
export function rollQuality(s) {
  const p = qualityOdds(s),
    r = random(s);
  return r < p.gold ? 2 : r < p.gold + p.silver ? 1 : 0;
}
export const growthSeconds = (s, type = 0) => CROPS[type].regen / (1 + s.levels.soil * 0.1);
export const digSeconds = (s, type = 0) =>
  (CROPS[type].dig * sceneOf(s).hardness) / toolOf(s).speed / digFactor(s);
export const workerPower = (s) =>
  (s.levels.helper * 0.36 + s.levels.sheep * 0.75 + s.levels.drone * 1.6) * (charm(s, 2) ? 1.18 : 1);
export const autoRate = (s) => workerPower(s) / (CROPS[0].dig * sceneOf(s).hardness);
export const availableCrops = (s) =>
  sceneOf(s).crops.filter((i, j) => j === 0 || s.earned >= CROPS[i].unlock);
export const unlocked = (s) => CROPS.filter((c) => s.earned >= c.unlock).length;
export function pickType(s) {
  const pool = availableCrops(s);
  return pool[Math.floor(random(s) * pool.length)];
}
// Seed newly unlocked varieties into *future* regrowth, without changing growing
// plants, existing work, quality rolls, or the value of previously gathered food.
export function nextSpecies(s, field) {
  const pool = availableCrops(s);
  const rare = pool.find((i) => !field.some((p) => p.type === i));
  return rare ?? pickType(s);
}
export function ensureField(s) {
  const f = (s.fields[s.scene] ??= []);
  while (f.length < PLANT_COUNT) {
    const i = f.length,
      type = pickType(s),
      growth = i < 32 || [49, 64, 81, 97, 112, 113].includes(i) ? 1 : 0.12 + random(s) * 0.7;
    f.push({ id: i, type, growth, work: 0, quality: growth >= 1 ? rollQuality(s) : 0, rolled: growth >= 1 });
  }
  return (s.fields[s.scene] = f);
}
export function harvest(s, type, quality = 0, manual = false) {
  if (bagCount(s) >= capacity(s)) return 0;
  if (manual && s.fair.meal?.id === 4) quality = Math.max(1, quality);
  const value = Math.round(
    CROPS[type].value * multiplier(s) * QUALITIES[quality].value * (manual ? handValue(s) : 1),
  );
  const origin = s.scene;
  let stack = s.bag.find(
    (q) => q.type === type && q.quality === quality && q.unitValue === value && q.origin === origin,
  );
  if (stack) stack.qty++;
  else s.bag.push({ type, quality, qty: 1, unitValue: value, origin });
  if (manual) {
    recordManual(s);
    trailProgress(s, 'cut', quality);
  }
  s.cut++;
  s.counts[type]++;
  s.qualityCounts[quality]++;
  if (!s.found.includes(type)) s.found.push(type);
  return value;
}
export function sell(s, market) {
  if (!market || Math.hypot(s.player.x - market.x, s.player.z - market.z) > 2.7) return 0;
  const value = bagValue(s);
  if (value) {
    trailProgress(s, 'sell');
    settleBasket(s);
  }
  s.coins += value;
  s.earned += value;
  s.total += value;
  s.bag = [];
  return value;
}
export function advanceDig(s, plants, ids, dt) {
  const done = [];
  if (!Number.isFinite(dt) || dt <= 0 || bagCount(s) >= capacity(s)) return done;
  for (const id of [...new Set(ids)].slice(0, toolOf(s).count)) {
    const p = plants[id];
    if (!p || p.growth < 1) continue;
    p.work = Math.min(1, p.work + dt / digSeconds(s, p.type));
    if (p.work >= 1) done.push(p.id);
  }
  return done;
}
export function workerTarget(s, plants, exclude, positions) {
  if (!workerPower(s) || bagCount(s) >= capacity(s)) return null;
  let best = null,
    score = Infinity;
  for (const p of plants) {
    if (p.growth < 1 || exclude.includes(p.id)) continue;
    const pos = positions?.[p.id];
    const d = pos ? Math.hypot(s.player.x - pos.x, s.player.z - pos.z) : p.id * 0.001;
    // Finish existing work before starting another patch. Keep a little distance
    // from the player's own swing and reserve all targeted plants for them.
    const cost = d + (pos && d < toolOf(s).reach ? 5 : 0) - (p.work > 0 ? 80 + p.work * 5 : 0);
    if (cost < score) {
      score = cost;
      best = p;
    }
  }
  return best;
}
export function advanceWorker(s, plants, exclude, dt, positions = null) {
  if (!Number.isFinite(dt) || dt <= 0) return [];
  const p = workerTarget(s, plants, exclude, positions);
  if (!p) return [];
  p.work = Math.min(1, p.work + (dt * workerPower(s)) / (CROPS[p.type].dig * sceneOf(s).hardness));
  return p.work >= 1 ? [p.id] : [];
}
export function regrow(s, dt) {
  for (const list of Object.values(s.fields))
    for (const p of list) {
      if (p.growth < 1) p.growth = Math.min(1, p.growth + dt / growthSeconds(s, p.type));
      if (p.growth >= 1 && !p.rolled) {
        p.quality = rollQuality(s);
        p.rolled = true;
      }
    }
}
export function consumePlant(s, p, manual = false) {
  if (!p || p.growth < 1) return 0;
  const value = harvest(s, p.type, p.quality || 0, manual);
  if (value) {
    p.growth = 0;
    p.work = 0;
    p.type = nextSpecies(s, s.fields[s.scene] || []);
    p.quality = 0;
    p.rolled = false;
  }
  return value;
}
export function harvestPlant(s, plants, id, positions, manual = true) {
  const p = plants[id],
    type = p.type,
    value = consumePlant(s, p, manual);
  if (value && type === 2) {
    const a = positions[id],
      nearby = plants
        .filter((q) => q.id !== id && q.growth < 1)
        .sort(
          (p, q) =>
            Math.hypot(positions[p.id].x - a.x, positions[p.id].z - a.z) -
            Math.hypot(positions[q.id].x - a.x, positions[q.id].z - a.z),
        )
        .slice(0, 3);
    for (const q of nearby) q.growth = Math.min(1, q.growth + 0.2);
    regrow(s, 0);
  }
  return value;
}
export const fullyUpgraded = (s) =>
  s.ownedTools.length === TOOLS.length &&
  s.ownedScenes.length === SCENES.length &&
  Object.keys(UPGRADES).every((k) => s.levels[k] === UPGRADES[k].max);
export function tickClock(s, dt) {
  if (!Number.isFinite(dt) || dt <= 0) return;
  advanceBuffs(s, dt);
  s.playSeconds += dt;
  if (!s.debug && !s.completedAt && fullyUpgraded(s)) s.completedAt = s.playSeconds;
}
export const springReward = (s) => Math.floor(Math.sqrt(s.earned / 18000));
export function prestige(s) {
  const reward = springReward(s);
  if (reward < 1) return null;
  const n = freshState();
  n.spring = s.spring + reward;
  n.season = s.season + 1;
  n.total = s.total;
  n.found = [...s.found];
  n.counts = [...s.counts];
  n.ownedScenes = [...s.ownedScenes];
  n.sound = s.sound;
  n.debug = s.debug;
  n.fair = restoreFair({ ...s.fair, pantry: [], energy: [], meal: null, wind: 0, amber: 0 });
  return n;
}
const validIds = (p, max, zero = true) => [
  ...new Set([
    ...(zero ? [0] : []),
    ...(Array.isArray(p) ? p.filter((i) => Number.isInteger(i) && i >= 0 && i < max) : []),
  ]),
];
export function restore(raw) {
  try {
    const p = JSON.parse(raw);
    if (!p || ![1, 2, 3, 4].includes(p.version)) return freshState();
    const s = freshState();
    for (const k of ['coins', 'earned', 'total', 'cut', 'spring', 'season', 'playSeconds'])
      if (Number.isFinite(p[k]) && p[k] >= 0) s[k] = p[k];
    s.fair = restoreFair(p.fair);
    s.season = Math.max(1, Math.floor(s.season));
    for (const k in UPGRADES)
      if (Number.isInteger(p.levels?.[k]) && p.levels[k] >= 0)
        s.levels[k] = Math.min(p.levels[k], UPGRADES[k].max);
    s.found = validIds(p.found, CROPS.length, false);
    s.counts = s.counts.map((_, i) =>
      Number.isFinite(p.counts?.[i]) ? Math.max(0, Math.floor(p.counts[i])) : 0,
    );
    s.qualityCounts = s.qualityCounts.map((_, i) =>
      Number.isFinite(p.qualityCounts?.[i]) ? Math.max(0, Math.floor(p.qualityCounts[i])) : 0,
    );
    s.sound = !!p.sound;
    s.debug = !!p.debug;
    s.savedAt = Number.isFinite(p.savedAt) ? p.savedAt : Date.now();
    s.rng = Number.isInteger(p.rng) ? p.rng >>> 0 : s.rng;
    s.completedAt = Number.isFinite(p.completedAt) ? p.completedAt : null;
    if (p.version >= 2) {
      s.ownedTools = validIds(p.ownedTools, TOOLS.length);
      s.tool = s.ownedTools.includes(p.tool) ? p.tool : 0;
      s.ownedScenes = validIds(p.ownedScenes, SCENES.length);
      s.scene = s.ownedScenes.includes(p.scene) ? p.scene : 0;
      for (const [id, list] of Object.entries(p.fields || {})) {
        if (!s.ownedScenes.includes(Number(id)) || !Array.isArray(list)) continue;
        s.fields[id] = list
          .slice(0, PLANT_COUNT)
          .map((q, i) => ({
            id: i,
            type: Number.isInteger(q?.type) && CROPS[q.type] ? q.type : 0,
            growth: Number.isFinite(q?.growth) ? Math.max(0, Math.min(1, q.growth)) : 0,
            work: Number.isFinite(q?.work) ? Math.max(0, Math.min(1, q.work)) : 0,
            quality: [0, 1, 2].includes(q?.quality) ? q.quality : 0,
            rolled: q?.rolled ?? q?.growth >= 1,
          }));
      }
    } else {
      const blade = Math.min(10, Math.max(0, Number(p.levels?.blade) || 0));
      for (let i = 0; i < blade; i++) s.coins += Math.ceil(25 * 1.7 ** i);
    }
    if (p.version >= 3) {
      s.bag = (Array.isArray(p.bag) ? p.bag : [])
        .filter(
          (q) =>
            q &&
            Number.isInteger(q.type) &&
            Number.isInteger(q.quality) &&
            CROPS[q.type] &&
            QUALITIES[q.quality] &&
            Number.isFinite(q.unitValue) &&
            q.unitValue > 0 &&
            Number.isInteger(q.qty) &&
            q.qty > 0,
        )
        .map((q) => ({
          type: q.type,
          quality: q.quality,
          origin: s.ownedScenes.includes(q.origin)
            ? q.origin
            : SCENES[s.scene].crops.includes(q.type)
              ? s.scene
              : (s.ownedScenes.find((id) => SCENES[id].crops.includes(q.type)) ?? s.scene),
          unitValue: Math.max(1, Math.round(q.unitValue)),
          qty: q.qty,
        }));
      let left = capacity(s);
      s.bag = s.bag
        .map((q) => {
          const qty = Math.min(left, q.qty);
          left -= qty;
          return { ...q, qty };
        })
        .filter((q) => q.qty);
      if (Number.isFinite(p.player?.x) && Number.isFinite(p.player?.z))
        s.player = {
          x: Math.max(-27, Math.min(25, p.player.x)),
          z: Math.max(-19, Math.min(24, p.player.z)),
          yaw: Number.isFinite(p.player.yaw) ? p.player.yaw : 0,
        };
    }
    if (p.guide && Number.isInteger(p.guide.step) && p.guide.step >= 0 && p.guide.step <= 4)
      s.guide = { step: p.guide.step, hidden: !!p.guide.hidden };
    return s;
  } catch {
    return freshState();
  }
}
export function offline(s, now = Date.now()) {
  if (!Number.isFinite(now) || now <= s.savedAt) return 0;
  const seconds = Math.min(7200, Math.max(0, (now - s.savedAt) / 1000));
  regrow(s, seconds);
  let count = 0;
  if (seconds >= 30) {
    const field = ensureField(s),
      limit = Math.floor(seconds * autoRate(s) * 0.5);
    for (const p of field) {
      if (count >= limit || bagCount(s) >= capacity(s)) break;
      if (p.growth >= 1 && consumePlant(s, p)) count++;
    }
  }
  s.savedAt = now;
  return count;
}
