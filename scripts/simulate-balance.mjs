import fs from 'node:fs';
import {
  freshState,
  ensureField,
  regrow,
  tickClock,
  bagCount,
  capacity,
  sell,
  price,
  buy,
  buyTool,
  unlockScene,
  TOOLS,
  SCENES,
  CROPS,
  UPGRADES,
  advanceDig,
  advanceWorker,
  harvestPlant,
  fullyUpgraded,
} from '../dist/engine.js';
import { fieldLayout, targetBatch } from '../dist/field-layout.js';
import { MARKET, SPAWN, findPath, followPath } from '../dist/navigation.js';

// A reproducible active player: walks to thickets, harvests a batch, returns when
// almost full and buys a varied progression at the market. No debug/time bonuses.
export function simulate(seed = 1, { duration = 10800, firstBasket = false } = {}) {
  const s = freshState();
  s.rng = seed;
  let f = ensureField(s),
    pos = fieldLayout(s.scene, s.season),
    path = [],
    active = [],
    returning = false,
    trips = 0,
    travel = 0,
    wait = 0,
    firstHarvestSeconds = null,
    firstSaleSeconds = null;
  const events = [],
    dt = 0.2;
  const plan = [
    ['tool', 1],
    ['basket', 1],
    ['soil', 1],
    ['tool', 2],
    ['scene', 1],
    ['helper', 1],
    ['soil', 2],
    ['basket', 2],
    ['tool', 3],
    ['scene', 2],
    ['sheep', 1],
    ['tool', 4],
    ['basket', 3],
    ['soil', 3],
    ['helper', 2],
    ['scene', 3],
    ['drone', 1],
    ['basket', 4],
    ['soil', 4],
    ['helper', 3],
    ['tool', 5],
    ['scene', 4],
    ['basket', 5],
    ['soil', 5],
    ['sheep', 2],
    ['helper', 4],
    ['drone', 2],
    ['sheep', 3],
    ['tool', 6],
  ];
  let step = 0;
  function shopping() {
    while (step < plan.length) {
      const [kind, id] = plan[step],
        cost = kind === 'tool' ? TOOLS[id].cost : kind === 'scene' ? SCENES[id].cost : price(s, kind);
      if (s.coins < cost) break;
      const done = kind === 'tool' ? buyTool(s, id) : kind === 'scene' ? unlockScene(s, id) : buy(s, kind);
      if (!done) throw Error('Invalid shopping plan');
      events.push({ at: Math.round(s.playSeconds), purchase: kind + ' ' + id, coins: s.coins });
      step++;
      if (kind === 'scene') {
        Object.assign(s.player, SPAWN);
        f = ensureField(s);
        pos = fieldLayout(s.scene, s.season);
      }
    }
  }
  function collect(id, manual = true) {
    if (harvestPlant(s, f, id, pos, manual) && firstHarvestSeconds === null)
      firstHarvestSeconds = +s.playSeconds.toFixed(1);
  }

  for (let t = 0; t < duration && !fullyUpgraded(s); t += dt) {
    regrow(s, dt);
    tickClock(s, dt);
    if (path.length) {
      travel += dt;
      followPath(s, path, dt);
    } else if (returning) {
      if (sell(s, MARKET) && firstSaleSeconds === null) firstSaleSeconds = +s.playSeconds.toFixed(1);
      trips++;
      returning = false;
      shopping();
    } else if (
      bagCount(s) >= capacity(s) - Math.max(1, TOOLS[s.tool].count * 0.5) ||
      (firstBasket && s.earned === 0 && bagCount(s) >= 6)
    ) {
      active = [];
      path = findPath(s.scene, s.player, MARKET);
      returning = true;
    } else if (active.length) {
      for (const id of advanceDig(s, f, active, dt)) collect(id);
      active = active.filter((id) => f[id].growth >= 1);
    } else {
      let best = null,
        score = -1;
      for (const p of f) {
        if (p.growth < 1) continue;
        const a = pos[p.id],
          distance = Math.hypot(a.x - s.player.x, a.z - s.player.z),
          batch = targetBatch(f, pos, p.id, s.tool, a),
          value = batch.reduce((n, id) => n + CROPS[f[id].type].value, 0);
        const candidate =
          value /
          (Math.max(...batch.map((id) => CROPS[f[id].type].dig)) / TOOLS[s.tool].speed + distance / 4.5 + 2);
        if (candidate > score) {
          score = candidate;
          best = p;
        }
      }
      if (best) {
        const a = pos[best.id];
        if (Math.hypot(a.x - s.player.x, a.z - s.player.z) > TOOLS[s.tool].reach * 0.75)
          path = findPath(s.scene, s.player, a);
        else active = targetBatch(f, pos, best.id, s.tool, s.player);
      } else if (bagCount(s)) {
        path = findPath(s.scene, s.player, MARKET);
        returning = true;
      } else wait += dt;
    }
    for (const id of advanceWorker(s, f, active, dt, pos)) collect(id, false);
  }
  tickClock(s, dt);
  return {
    seed,
    firstHarvestSeconds,
    firstSaleSeconds,
    tools: s.ownedTools,
    scenes: s.ownedScenes,
    completed: fullyUpgraded(s),
    minutes: +(s.playSeconds / 60).toFixed(2),
    trips,
    travelMinutes: +(travel / 60).toFixed(2),
    waitMinutes: +(wait / 60).toFixed(2),
    earned: s.earned,
    harvested: s.cut,
    qualityCounts: s.qualityCounts,
    levels: s.levels,
    events,
  };
}
if (process.argv[1]?.endsWith('simulate-balance.mjs')) {
  const seeds = [19731, 31, 104729, 71231, 91823],
    results = seeds.map(simulate),
    report = {
      method:
        'Active player, exact engine, 0.2-second steps; includes navigation, regrowth, qualities, capacity, sale, workers and sequential purchases; excludes debug, offline and prestige.',
      results,
    };
  fs.mkdirSync('reports', { recursive: true });
  fs.writeFileSync('reports/balance.json', JSON.stringify(report, null, 2));
  console.log(results.map(({ events, ...r }) => r));
  if (results.some((r) => !r.completed)) process.exitCode = 1;
}
