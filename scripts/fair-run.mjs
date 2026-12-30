import {
  freshState,
  bagCount,
  capacity,
  buy,
  buyTool,
  price,
  fullyUpgraded,
  TOOLS,
  SCENES,
  availableCrops,
  UPGRADES,
  bagValue,
} from '../dist/engine.js';
import { Expedition } from '../dist/expedition.js';
import { claimOrder, orderStatus, cook, suggestedDish, VILLAGERS, openFestival } from '../dist/festival.js';
import { writeFileSync } from 'node:fs';

const plan = [
  ['tool', 1],
  ['basket', 1],
  ['soil', 1],
  ['helper', 1],
  ['tool', 2],
  ['scene', 1],
  ['soil', 2],
  ['basket', 2],
  ['tool', 3],
  ['scene', 2],
  ['sheep', 1],
  ['basket', 3],
  ['soil', 3],
  ['helper', 2],
  ['tool', 4],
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
export function playFair(seed = 19731, style = 'guided', duration = 10800, checkpoint) {
  const s = freshState();
  s.rng = seed;
  let trips = 0,
    walking = 0,
    waiting = 0,
    thinking = 0,
    delay = 0,
    actions = 0,
    first = 0,
    firstSale = 0,
    firstBuy = 0,
    done = 0,
    batches = 0;
  const events = [],
    mark = (event) => {
      events.push({ at: Math.round(s.playSeconds), event, coins: s.coins });
      checkpoint?.(event, s);
    };
  const ex = new Expedition(s, (event, data) => {
    if (event === 'cut' && !first) first = s.playSeconds;
    if (event === 'cut' && s.cut === 5) checkpoint?.('first basket', s);
    if (event === 'dig') batches++;
    if (event === 'sale') {
      trips++;
      if (!firstSale) firstSale = s.playSeconds;
      shop();
    }
  });
  let index = 0;
  function shop() {
    while (index < plan.length) {
      const [key, id] = plan[index],
        cost = key === 'tool' ? TOOLS[id].cost : key === 'scene' ? SCENES[id].cost : price(s, key);
      if (s.coins < cost || (key === 'scene' && s.fair.step < id * 2)) break;
      const ok = key === 'tool' ? buyTool(s, id) : key === 'scene' ? ex.travel(id) : buy(s, key);
      if (!ok) throw Error('invalid purchase ' + key + id);
      if (!firstBuy) firstBuy = s.playSeconds;
      mark(key + ' ' + id);
      index++;
      delay += 0.8;
    }
  }
  const dt = 0.2;
  for (let t = 0; t < duration; t += dt) {
    const q = orderStatus(s);
    if (q?.ready && !s.fair.ending) {
      const claimed = claimOrder(s, q.index);
      mark(claimed.title);
      delay += style === 'casual' ? 9 : 3;
      if (style !== 'basic' && !s.fair.meal && s.fair.tasting[q.scene] && cook(s, q.scene))
        mark('taste ' + q.scene);
      shop();
    }
    if (s.fair.step === 10 && !s.fair.ending) {
      if (s.scene !== 0) ex.travel(0);
      if (ex.near) {
        openFestival(s, ex.near);
        mark('开席');
        ex.travel(4);
      } else if (!ex.path.length) ex.home();
    }
    if (fullyUpgraded(s) && s.fair.ending) {
      done = s.playSeconds;
      break;
    }
    if (
      style !== 'basic' &&
      s.fair.step &&
      s.fair.energy[s.scene] === VILLAGERS[s.scene].cost &&
      Math.round(t * 5) % 10 === 0
    )
      ex.power();
    if (style === 'guided' && ex.timing?.open && batches % 3 === 0) ex.assist();
    if (style !== 'basic' && !s.fair.meal && ex.near && !ex.path.length && s.fair.step > 0) {
      const dish = suggestedDish(s);
      if (dish >= 0 && cook(s, dish)) {
        delay += 0.8;
        mark('cook ' + dish);
      }
    }
    if (ex.path.length) walking += dt;
    else if (ex.active.length) {
    } else if (delay > 0) {
      delay -= dt;
      thinking += dt;
    } else if (!ex.active.length && !ex.returning) {
      const n = bagCount(s),
        max = capacity(s),
        task = orderStatus(s);
      if (
        n &&
        (n >= (trips === 0 ? 6 : Math.max(1, max - TOOLS[s.tool].count * 0.55)) ||
          (!s.fair.ending && task?.deliver && !task.ready && task.tools) ||
          (trips < 2 && s.coins + bagValue(s) >= 120))
      ) {
        ex.home();
        delay += 0.4;
      } else {
        if (!ex.seek(style !== 'basic' && !s.fair.ending)) {
          if (n) ex.home();
          else waiting += dt;
        }
        actions++;
        delay = style === 'casual' ? 1.6 : style === 'basic' ? 0.4 : 0;
      }
    }
    ex.advance(dt);
  }
  ex.checkAwards();
  return {
    seed,
    style,
    minutes: +(s.playSeconds / 60).toFixed(2),
    endingMinutes: +(s.fair.ending / 60).toFixed(2),
    complete: !!done,
    first: +first.toFixed(1),
    firstSale: +firstSale.toFixed(1),
    firstBuy: +firstBuy.toFixed(1),
    trips,
    actions,
    batches,
    walking: Math.round(walking),
    waiting: Math.round(waiting),
    thinking: Math.round(thinking),
    stamps: s.fair.stamps.length,
    step: s.fair.step,
    harvests: s.cut,
    manual: s.fair.manual,
    earned: s.earned,
    powers: s.fair.powers,
    recipes: s.fair.cooked,
    finesse: s.fair.finesse,
    current: s.scene,
    ...(!done ? { order: orderStatus(s), pool: availableCrops(s) } : {}),
    events,
  };
}
if (process.argv[1]?.endsWith('fair-run.mjs')) {
  const report = {
    method:
      'Game Expedition, 0.2 s timestep. Start with empty basket and 0 coins. Walk to mature plants, collect, carry back, sell, turn in quests, unlock each map, finish festival and max all equipment. No debug mode, offline earnings or prestige. Guided tracks orders, cooks surplus food and times a boost on every third batch. Basic picks nearest without food, timing or powers. Casual tracks orders, uses dishes and adds 1.6 s between batches. Timers exclude menus. Measures simulations only.',
    results: [],
  };
  for (const style of ['guided', 'casual', 'basic'])
    for (const seed of [19731, 31, 104729, 71231, 91823]) {
      const r = playFair(seed, style);
      report.results.push(r);
      console.log([
        r.seed,
        r.style,
        r.first,
        r.firstSale,
        r.firstBuy,
        r.endingMinutes,
        r.minutes,
        r.step,
        r.complete,
        r.trips,
        r.batches,
        r.waiting,
      ]);
      if (!r.complete) {
        console.log(r.order);
        process.exitCode = 1;
        break;
      }
    }
  writeFileSync('reports/fair.json', JSON.stringify(report, null, 2) + '\n');
}
