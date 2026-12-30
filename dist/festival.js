import { restoreTrails, charm } from './trails.js';
// The village buys the player's basket at its normal price. Ingredients belong
// to the public kitchen after settlement. A serving cannot be spent twice.
import { restoreAlbum, photos } from './wildlife.js';
export const VILLAGERS = [
  {
    name: '桂婶',
    job: '集市掌柜',
    place: '南坡',
    color: '#bf6940',
    stall: '春风菜摊',
    skill: '春风催芽',
    effect: '最近 16 株增加 55% 生长进度，成熟时照常抽取品质。',
    cost: 12,
  },
  {
    name: '阿湛',
    job: '水磨坊主',
    place: '溪畔',
    color: '#387f9e',
    stall: '溪畔茶座',
    skill: '溪流轻身',
    effect: '接下来的 45 秒，步速加快 65%，挖取速度加快 20%。',
    cost: 18,
  },
  {
    name: '青筠',
    job: '竹编师傅',
    place: '竹林',
    color: '#36846a',
    stall: '竹编工坊',
    skill: '竹露凝珠',
    effect: '就近为 8 株普通成熟野菜点上银星，已挖的进度保留。',
    cost: 24,
  },
  {
    name: '谷伯',
    job: '梯田守望人',
    place: '梯田',
    color: '#bd7b27',
    stall: '丰收长桌',
    skill: '金穗满仓',
    effect: '接下来 28 株手采野菜的装筐单价增加 50%。',
    cost: 32,
  },
  {
    name: '阿萤',
    job: '花灯匠人',
    place: '秘境',
    color: '#7360ae',
    stall: '萤火灯会',
    skill: '星光引路',
    effect: '将最近 5 株非金星成熟野菜变成金星。',
    cost: 40,
  },
];
// [crop id, number] pairs refer to produce delivered in that chapter's region.
export const energyCost = (s, i = s.scene) => Math.ceil(VILLAGERS[i].cost * (charm(s, 4) ? 0.8 : 1));
export const ORDERS = [
  {
    title: '尝一口春天',
    need: [[0, 6]],
    coins: 12,
    line: '灶里的火醒了，集市还在打盹。挖六株荠菜回来，我包一笼热馄饨。',
    done: '第一笼馄饨出锅了。挑一碗带在路上吧，山风也能帮你催芽。',
  },
  {
    title: '给菜摊扎个花环',
    need: [
      [0, 15],
      [5, 3],
    ],
    coins: 68,
    tool: 1,
    line: '摊子在库房睡了一冬。你去找三叶草，我去把旧棚布洗干净。',
    done: '一片叶子拴一个结。花环一挂，村里人就知道南坡开摊啦。',
  },
  {
    title: '水车旁的清茶',
    need: [
      [3, 5],
      [2, 4],
    ],
    coins: 260,
    tool: 2,
    line: '水轮又转起来了。我记得，爷爷每次磨完面，都会泡一壶薄荷茶。',
    done: '茶还是那个味道。喝完记得把杯子扣在石头上，免得蝴蝶掉进去。',
  },
  {
    title: '再添一张茶桌',
    need: [
      [7, 12],
      [6, 10],
      [3, 6],
    ],
    coins: 550,
    tool: 2,
    line: '桥边歇脚的人多了，野葱饼总是不够卖。帮我备点料，我把桌椅搬去南坡。',
    done: '两张凳子挨着摆。你要是也累了，靠水车那张留给你。',
  },
  {
    title: '雾里的新芽',
    need: [
      [8, 9],
      [1, 8],
    ],
    coins: 1050,
    tool: 3,
    line: '竹雾深时，顺着卷起来的小芽找，能找到一整丛。先去收购站把菜放下。',
    done: '你带回来的弯弯小芽，像极了我刚学竹编时的第一道结。',
  },
  {
    title: '装得下满山的篮子',
    need: [
      [8, 16],
      [7, 14],
      [3, 10],
    ],
    coins: 1850,
    tool: 3,
    line: '总有人问我，怎样才能编一只装下满山春色的篮子。你带点菜来，咱们试试。',
    done: '篾条绕满了三十圈。竹棚搭好了，以后回村的路也轻快些。',
  },
  {
    title: '霞光拌饭',
    need: [
      [9, 15],
      [10, 10],
    ],
    coins: 3600,
    tool: 4,
    line: '夕阳一落，田埂就和灶火一个颜色。挑些紫红的嫩叶，我们做一碗霞光饭。',
    done: '等风车转过第三圈就揭锅。来，第一勺是你的。',
  },
  {
    title: '长桌的另一头',
    need: [
      [9, 24],
      [8, 14],
      [10, 18],
    ],
    coins: 6500,
    tool: 4,
    line: '把各家的桌子拼起来，能从田这头排到那头。还缺几盘下饭的小菜。',
    done: '桌脚一高一低，我用旧年历垫好了。等灯一亮，就能开席。',
  },
  {
    title: '一碗星星',
    need: [
      [4, 20],
      [11, 16],
    ],
    coins: 12500,
    tool: 5,
    line: '夜里池塘边有两种光，一种会飞，一种长在地上。把地上的那种带回来吧。',
    done: '荠菜叶上的光映进碗里，像把整条银河都舀了进来。',
  },
  {
    title: '等一盏回家的灯',
    need: [
      [4, 36],
      [11, 30],
      [10, 28],
    ],
    coins: 21500,
    tool: 5,
    line: '还差最后一批夜菜。等你回来，五个摊子一起点灯，谁也不许先吃。',
    done: '你看，灯火一路亮到了山脚。我们约好，明年开春还在这里见。',
  },
];
export const RECIPES = [
  { name: '荠菜馄饨', need: [[0, 3]], effect: '接下来 24 株手采加快 25%', uses: 24, icon: 'bowl' },
  {
    name: '溪水薄荷茶',
    need: [
      [3, 3],
      [2, 2],
    ],
    effect: '步行速度提高 38%，持续 180 秒',
    uses: 180,
    icon: 'cup',
  },
  {
    name: '竹筒山蔬',
    need: [
      [8, 4],
      [7, 3],
    ],
    effect: '接下来 45 株手采单价提高 30%',
    uses: 45,
    icon: 'bamboo',
  },
  {
    name: '落霞拌饭',
    need: [
      [10, 5],
      [9, 5],
    ],
    effect: '接下来 60 株手采加快 45%',
    uses: 60,
    icon: 'rice',
  },
  {
    name: '萤光菌汤',
    need: [
      [4, 6],
      [11, 5],
    ],
    effect: '接下来 36 株手采至少银星',
    uses: 36,
    icon: 'pot',
  },
];
export const SCARVES = ['山茶红', '雨后青', '蜜橘黄', '竹叶绿', '晚霞粉', '萤火蓝'];
export const BADGES = [
  ['第一抹绿', '采下一株野菜', (s) => s.found.length > 0],
  ['第一笔生意', '把第一篓菜卖给收购站', (s) => s.fair.sales > 0 || s.total > 0],
  ['一双巧手', '拥有木柄小铲', (s) => s.ownedTools.includes(1)],
  ['大丰收', '亲手一次收进至少五株', (s) => s.fair.best >= 5],
  ['守摊人', '搭好第一座摊子', (s) => s.fair.step >= 2],
  ['桥那边', '走到溪畔木桥东岸', (s) => s.fair.bridge],
  ['山野小队', '阿姨、小羊和无人机同时帮忙', (s) => s.levels.helper * s.levels.sheep * s.levels.drone > 0],
  ['一桌春色', '亲自做过五道料理', (s) => s.fair.cooked.every((n) => n > 0)],
  ['小小博物家', '采集过十二个品种', (s) => s.found.length >= 12],
  ['金色清晨', '采到 50 株金星野菜', (s) => s.qualityCounts[2] >= 50],
  ['五地行者', '在每片田野使用一次当地能力', (s) => s.fair.powers.every((n) => n > 0)],
  ['万家灯火', '在南坡开席', (s) => s.fair.ending > 0],
  ['长街熟客', '完成 5 份集市加单', (s) => s.fair.repeat >= 5],
  ['山野大师', '全工具、地图与升级满级', (s) => !!s.completedAt],
  ['春去春又回', '迎接新的春天', (s) => s.season > 1],
  ['带回五封春信', '收齐五件山野信物', (s) => s.fair.trails.records.every((a) => a.won)],
  ['恰到好处', '在金色区间借力采集 25 次', (s) => s.fair.finesse >= 25],
  ['山野相逢', '拍下五地的小动物', (s) => photos(s) === 5],
];
const number = (n, max = 1e9) => (Number.isFinite(n) ? Math.max(0, Math.min(n, max)) : 0);
const count = (n, max) => Math.floor(number(n, max));
const vector = (src, len = 5, max) => Array.from({ length: len }, (_, i) => count(src?.[i], max));
export function restoreFair(raw = {}) {
  const a = raw || {},
    step = count(a.step, ORDERS.length),
    dish = Number.isInteger(a.meal?.id) && a.meal.id >= 0 && a.meal.id < Math.ceil(step / 2) ? a.meal.id : -1;
  return {
    step,
    album: restoreAlbum(a.album),
    finesse: count(a.finesse),
    tasting: vector(a.tasting, 5, 1).map((n, i) => (i * 2 < step ? n : 0)),
    trails: restoreTrails(a.trails),
    pantry: Array.from({ length: 5 }, (_, i) => vector(a.pantry?.[i], 12, 9999)),
    energy: vector(a.energy).map((n, i) => Math.min(n, VILLAGERS[i].cost)),
    powers: vector(a.powers),
    wind: number(a.wind, 45),
    amber: count(a.amber, 28),
    sales: count(a.sales),
    best: count(a.best, 18),
    cooked: vector(a.cooked),
    manual: count(a.manual),
    bridge: !!a.bridge,
    ending: step === 10 ? number(a.ending) : 0,
    repeat: step === 10 ? count(a.repeat) : 0,
    scarf: count(a.scarf, Math.floor(step / 2)),
    stamps: BADGES.flatMap((_, i) => (Array.isArray(a.stamps) && a.stamps.includes(i) ? [i] : [])),
    meal: dish < 0 || !(a.meal.left > 0) ? null : { id: dish, left: number(a.meal.left, RECIPES[dish].uses) },
    tracked: a.tracked !== false,
  };
}
export function settleBasket(s) {
  const f = s.fair;
  f.sales++;
  for (const item of s.bag) {
    const shelf = f.pantry[item.origin ?? s.scene];
    shelf[item.type] = Math.min(9999, shelf[item.type] + item.qty);
  }
}
export function orderOf(s) {
  const f = s.fair;
  if (f.step < 10) return { ...ORDERS[f.step], scene: Math.floor(f.step / 2), index: f.step };
  if (!f.ending) return null;
  const scene = (f.repeat * 3 + s.season - 1) % 5,
    d = RECIPES[scene],
    size = 2 + (f.repeat % 4);
  return {
    scene,
    index: 10 + f.repeat,
    title: d.name + ' · 加单',
    need: d.need.map(([id, n]) => [id, n * size]),
    coins: [240, 960, 2500, 5500, 13600][scene] * size,
    tool: 0,
    line: '老街又到了赶集的日子，街坊们都惦记着你带来的味道。',
    done: '热气腾腾的一桌菜，赶集的人慢慢围了上来。',
  };
}
export function progressFor(s, scene, need) {
  return need.map(([type, qty]) => {
    const stored = s.fair.pantry[scene][type],
      packed = s.bag.reduce(
        (n, i) => n + ((i.origin ?? s.scene) === scene && i.type === type ? i.qty : 0),
        0,
      );
    return { type, qty, stored, packed, missing: Math.max(0, qty - stored - packed) };
  });
}
export function orderStatus(s) {
  const order = orderOf(s);
  if (!order) return null;
  const items = progressFor(s, order.scene, order.need);
  const tools = s.ownedTools.includes(order.tool || 0),
    land = s.ownedScenes.includes(order.scene);
  return {
    ...order,
    items,
    tools,
    land,
    ready: tools && land && items.every((i) => i.stored >= i.qty),
    deliver: items.every((i) => !i.missing),
  };
}
function spend(s, scene, need) {
  const shelf = s.fair.pantry[scene];
  for (const [id, n] of need) shelf[id] -= n;
}
export function claimOrder(s, expected) {
  const q = orderStatus(s),
    f = s.fair;
  if (!q?.ready || q.index !== expected) return false;
  spend(s, q.scene, q.need);
  s.coins += q.coins;
  s.total += q.coins;
  s.earned += q.coins;
  if (f.step < 10) {
    f.step++;
    if (f.step % 2 === 0) f.scarf = f.step / 2;
    else f.tasting[q.scene] = 1;
  } else f.repeat++;
  return q;
}
export function openFestival(s, near) {
  if (!near || s.scene !== 0 || s.fair.step !== 10 || s.fair.ending) return false;
  s.fair.ending = Math.max(1, Math.ceil(s.playSeconds));
  return true;
}
export function dishStatus(s, id) {
  const dish = RECIPES[id],
    f = s.fair;
  if (!dish || !Number.isInteger(id) || id < 0 || id * 2 >= f.step)
    return { open: false, ready: false, tasting: false, reserved: false };
  const items = progressFor(s, id, dish.need),
    order = orderOf(s),
    tasting = f.tasting[id] > 0;
  const ready = tasting || items.every((i) => i.stored >= i.qty);
  const reserved =
    !tasting &&
    order?.scene === id &&
    items.some((i) => order.need.some(([type, qty]) => type === i.type && i.stored - i.qty < qty));
  return { open: true, ready, tasting, reserved };
}
export function suggestedDish(s) {
  if (s.fair.meal) return -1;
  const choices = RECIPES.map((_, i) => i).reverse();
  for (const i of choices) if (s.fair.tasting[i]) return i;
  return (
    choices.find((i) => {
      const d = dishStatus(s, i);
      return d.ready && !d.reserved;
    }) ?? -1
  );
}
export function cook(s, id, replace = false) {
  const f = s.fair,
    { ready, tasting, reserved } = dishStatus(s, id);
  if (!ready || (!replace && (f.meal || reserved))) return false;
  const dish = RECIPES[id];
  if (tasting) f.tasting[id]--;
  else spend(s, id, dish.need);
  f.meal = { id, left: dish.uses };
  f.cooked[id]++;
  return true;
}
export function stamp(s) {
  const newOnes = [];
  if (!s.debug)
    BADGES.forEach(([, , check], i) => {
      if (!s.fair.stamps.includes(i) && check(s)) {
        s.fair.stamps.push(i);
        newOnes.push(i);
      }
    });
  return newOnes;
}
export function advanceBuffs(s, dt) {
  const f = s.fair;
  if (!f) return;
  f.wind = Math.max(0, f.wind - dt);
  if (f.meal?.id === 1 && (f.meal.left -= dt) <= 0) f.meal = null;
  if (s.scene === 1 && s.player.x > 14) f.bridge = true;
}
export function walkFactor(s) {
  const f = s.fair;
  if (!f) return 1;
  return (
    (charm(s, 1) ? 1.15 : 1) *
    (f.step >= 6 ? 1.1 : 1) *
    (f.wind > 0 ? 1.65 : 1) *
    (f.meal?.id === 1 ? 1.38 : 1)
  );
}
export function digFactor(s) {
  const f = s.fair;
  if (!f) return 1;
  return (
    (charm(s, 0) ? 1.1 : 1) * (f.wind > 0 ? 1.2 : 1) * (f.meal?.id === 0 ? 1.25 : f.meal?.id === 3 ? 1.45 : 1)
  );
}
export function handValue(s) {
  const f = s.fair;
  return (charm(s, 3) ? 1.1 : 1) * (f.amber ? 1.5 : 1) * (f.meal?.id === 2 ? 1.3 : 1);
}
export function recordManual(s) {
  const f = s.fair;
  f.manual++;
  f.energy[s.scene] = Math.min(VILLAGERS[s.scene].cost, f.energy[s.scene] + 1);
  if (f.amber) f.amber--;
  if (f.meal && f.meal.id !== 1 && --f.meal.left <= 0) f.meal = null;
}
export function usePower(s, plants, positions) {
  const f = s.fair,
    id = s.scene;
  if (!f.step || f.energy[id] < energyCost(s, id)) return false;
  const distance = (p) => Math.hypot(positions[p.id].x - s.player.x, positions[p.id].z - s.player.z);
  let changed = 0;
  if (id === 0 || id === 2 || id === 4) {
    const choices = plants
      .filter((p) => (id === 0 ? p.growth < 1 : p.growth >= 1 && p.quality < (id === 2 ? 1 : 2)))
      .sort((p, q) => distance(p) - distance(q))
      .slice(0, [16, 0, 8, 0, 5][id]);
    for (const p of choices) {
      if (id === 0) p.growth = Math.min(1, p.growth + 0.55);
      else {
        p.quality = id === 2 ? 1 : 2;
        p.rolled = true;
      }
      changed++;
    }
  } else if (id === 1 && !f.wind) {
    f.wind = 45;
    changed = 1;
  } else if (id === 3 && !f.amber) {
    f.amber = 28;
    changed = 1;
  }
  if (!changed) return false;
  f.powers[id]++;
  f.energy[id] = 0;
  return changed;
}
