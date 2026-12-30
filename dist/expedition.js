import {
  ensureField,
  toolOf,
  digSeconds,
  advanceDig,
  advanceWorker,
  harvestPlant,
  regrow,
  tickClock,
  capacity,
  bagCount,
  sell,
  unlockScene,
  CROPS,
  SCENES,
  growthSeconds,
  availableCrops,
} from './engine.js';
import { fieldLayout, targetBatch } from './field-layout.js';
import { MARKET, SPAWN, walkable, findPath, movePlayer, followPath, segmentClear } from './navigation.js';
import { advanceGuide, restoreGuide } from './progression.js';
import { TRAILS, trailProgress, discoverTrail, atClue } from './trails.js';
import { orderStatus, stamp, usePower, VILLAGERS, energyCost } from './festival.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// The field guide may offer an owned, mature patch before showing a locked map.
// Looking at a specimen never spends coins or generates new beds.
export function findHabitat(s, type) {
  const crop = CROPS[type];
  if (!crop) return null;
  const ids = SCENES.map((_, id) => id).filter((i) => SCENES[i].crops.includes(type));
  const owned = ids
    .filter((i) => s.ownedScenes.includes(i))
    .sort((a, b) => Number(b === s.scene) - Number(a === s.scene));
  if (!owned.length) return { kind: 'map', scene: ids[0] };
  const eligible = owned.filter((i) => crop.unlock <= s.earned || SCENES[i].crops[0] === type);
  if (!eligible.length) return { kind: 'income', remaining: crop.unlock - s.earned };
  let next;
  for (const scene of eligible) {
    const field = s.fields[scene];
    if (!field?.length) {
      next ??= { kind: 'visit', scene };
      continue;
    }
    let ripe = 0,
      secs = Infinity;
    for (const plant of field)
      if (plant.type === type) {
        if (plant.growth >= 1) ripe++;
        else secs = Math.min(secs, Math.ceil((1 - plant.growth) * growthSeconds(s, type)));
      }
    if (ripe) return { kind: 'ripe', scene, ripe };
    if (Number.isFinite(secs) && (!next || secs < (next.secs ?? Infinity)))
      next = { kind: 'growing', scene, secs };
  }
  return next ?? { kind: 'absent', scene: eligible[0] };
}
export class Expedition {
  constructor(state, emit = () => {}) {
    this.s = state;
    this.emit = emit;
    state.guide = restoreGuide(state);
    this.load();
  }
  get full() {
    return bagCount(this.s) >= capacity(this.s);
  }
  get hasRoute() {
    return this.s.fair.step >= 4;
  }
  get near() {
    return distance(this.s.player, MARKET) <= 2.7;
  }
  get movingTo() {
    return this.path.at(-1);
  }
  load() {
    const s = this.s;
    this.field = ensureField(s);
    this.positions = fieldLayout(s.scene, s.season);
    if (!walkable(s.scene, s.player.x, s.player.z)) Object.assign(s.player, SPAWN);
    this.cancel();
  }
  cancel() {
    this.path = [];
    this.active = [];
    this.aim = null;
    this.returning = false;
    this.chain = false;
    this.batch = 0;
    this.exploring = false;
    this.watching = false;
    this.rhythm = null;
    this.s.player.moving = false;
  }
  tell(text) {
    this.emit('tip', { text });
    return false;
  }
  // Travelling should never be a shortcut to teleport a full bag to the market.
  travel(id) {
    if (this.s.scene === id || !unlockScene(this.s, id)) return false;
    Object.assign(this.s.player, SPAWN);
    this.load();
    this.emit('scene', { id });
    return true;
  }
  to(point) {
    this.cancel();
    this.path = findPath(this.s.scene, this.s.player, point);
    return this.path.length > 0 || this.tell('这里走不过去，试试旁边的空地。');
  }
  explore() {
    const s = this.s;
    if (!s.fair.step || s.fair.trails.records[s.scene].open) return false;
    if (atClue(s)) return this.discover();
    if (!this.to(TRAILS[s.scene])) return false;
    this.exploring = true;
    return true;
  }
  discover() {
    const s = this.s;
    if (!discoverTrail(s, s.scene)) return false;
    this.cancel();
    this.emit('trail', { id: s.scene });
    return true;
  }
  sell() {
    const s = this.s,
      qty = bagCount(s);
    if (!this.near) return this.tell('走到收购站旁边才能售卖。');
    if (!qty) return this.tell('竹篓是空的，先去挖几株野菜吧。');
    const before = availableCrops(s),
      value = sell(s, MARKET);
    this.cancel();
    // Recently cleared patches can sprout a newly introduced species. Preserve
    // all mature plants, quality, work and the remaining growth fraction.
    const newcomers = availableCrops(s).filter((i) => !before.includes(i));
    if (newcomers.length) {
      const beds = this.field
        .filter((p) => p.growth < 0.55 && !p.work && !p.rolled)
        .sort((a, b) => a.growth - b.growth);
      beds.slice(0, newcomers.length * 5).forEach((p, i) => (p.type = newcomers[i % newcomers.length]));
    }
    advanceGuide(s, 'sale');
    this.emit('sale', { qty, value, newcomers });
    return value;
  }
  home() {
    if (this.near && bagCount(this.s)) return this.sell();
    if (!this.to(MARKET)) return false;
    this.returning = true;
    return true;
  }
  batchFor(id, center = this.s.player) {
    return targetBatch(this.field, this.positions, id, this.s.tool, center).filter((other) =>
      segmentClear(this.s.scene, center, this.positions[other]),
    );
  }
  nearest({ wanted = null, inReach = false, quality = false } = {}) {
    let best = null,
      score = Infinity;
    for (const p of this.field) {
      if (p.growth < 1 || (wanted && !wanted.includes(p.type))) continue;
      const pos = this.positions[p.id],
        d = distance(pos, this.s.player);
      if (inReach && (d > toolOf(this.s).reach || !segmentClear(this.s.scene, this.s.player, pos))) continue;
      const weight = d - (quality ? p.quality * 1.7 : 0) - p.work * 1.5;
      if (weight < score) {
        score = weight;
        best = p.id;
      }
    }
    return best;
  }
  // Request tracking is a direction aid, never a remote harvest.
  wanted() {
    const q = orderStatus(this.s);
    return q?.scene === this.s.scene ? q.items.filter((i) => i.missing).map((i) => i.type) : [];
  }
  orderPacked() {
    const q = orderStatus(this.s);
    return !!q && q.land && q.tools && q.deliver && !q.ready;
  }
  forage(type) {
    const target = findHabitat(this.s, type);
    if (!target || !this.s.ownedScenes.includes(target.scene)) return false;
    if (this.full) return this.tell('背篓已满，先回收购站卖菜。');
    if (!['ripe', 'visit'].includes(target.kind)) {
      return this.tell(
        target.secs ? '还要 ' + target.secs + ' 秒成熟。' : '附近没长出这种野菜。采些别的，让新芽冒出来吧。',
      );
    }
    if (this.s.scene !== target.scene && !this.travel(target.scene)) return false;
    const id = this.nearest({ wanted: [type] });
    if (id === null) return this.tell('这片地的野菜正在生长，过一会儿再来吧。');
    return this.start(id);
  }
  seek(forOrder = false, chain = false) {
    if (this.full) return this.tell('背篓满啦。回收购站售卖，或去小铺扩容。');
    const wanted = forOrder ? this.wanted() : [];
    let id = wanted.length ? this.nearest({ wanted }) : null;
    if (id === null) id = this.nearest();
    if (id === null) return this.tell('野菜还在长，先回去卖菜或到别处逛逛吧。');
    return this.start(id, chain);
  }
  start(id, chain = false) {
    const s = this.s,
      plant = this.field[id];
    if (!plant) return false;
    if (this.full) return this.tell('背篓已满，先回收购站卖菜。');
    if (plant.growth < 1)
      return this.tell(
        `${CROPS[plant.type].name}还要 ${Math.ceil((1 - plant.growth) * growthSeconds(s, plant.type))} 秒成熟`,
      );
    this.cancel();
    const pos = this.positions[id],
      d = distance(s.player, pos);
    // Stop at a natural reach, rather than standing directly on a plant.
    if (d > toolOf(s).reach * 0.88 || !segmentClear(s.scene, s.player, pos)) {
      const reach = Math.min(0.85 + Math.max(0, s.tool - 1) * 0.25, d * 0.78);
      const stop = {
        x: pos.x + ((s.player.x - pos.x) * reach) / d,
        z: pos.z + ((s.player.z - pos.z) * reach) / d,
      };
      this.path = findPath(s.scene, s.player, segmentClear(s.scene, pos, stop) ? stop : pos);
      if (!this.path.length) this.path = findPath(s.scene, s.player, pos);
      if (!this.path.length) return this.tell('前方有障碍，换个位置试试。');
    }
    this.aim = id;
    this.chain = chain;
    if (!this.path.length) this.acquire();
    return true;
  }
  acquire() {
    if (this.aim === null) return;
    const a = this.positions[this.aim],
      s = this.s;
    if (distance(a, s.player) > 0.05) s.player.yaw = Math.atan2(a.x - s.player.x, a.z - s.player.z);
    this.active = this.batchFor(this.aim).slice(0, capacity(s) - bagCount(s));
    if (this.active.length) {
      const target = this.active.reduce((a, b) =>
        digSeconds(s, this.field[a].type) > digSeconds(s, this.field[b].type) ? a : b,
      );
      this.rhythm = { id: target, used: false };
      this.emit('dig', { tool: s.tool, ids: this.active });
    } else this.cancel();
  }
  get timing() {
    const beat = this.rhythm;
    if (!beat || !this.active.includes(beat.id) || !this.s.fair.sales) return null;
    const work = this.field[beat.id].work;
    return { work, used: beat.used, open: !beat.used && work >= 0.56 && work <= 0.82 };
  }
  // Only a deliberate second press can speed the current stroke. Holding the
  // key or using automatic collection still completes the full action on its own.
  assist() {
    if (!this.timing?.open) return false;
    this.rhythm.used = true;
    for (const id of this.active) {
      const p = this.field[id];
      p.work = Math.min(0.9999, p.work + 0.16);
    }
    this.s.fair.finesse++;
    this.emit('finesse', { id: this.rhythm.id });
    return true;
  }
  power() {
    const s = this.s,
      v = VILLAGERS[s.scene],
      remaining = energyCost(s) - s.fair.energy[s.scene];
    if (!s.fair.step) return this.tell('完成桂婶的第一份委托后，就能使用山野之力。');
    if (remaining > 0) return this.tell(`再亲手采 ${remaining} 株就能使用${v.skill}`);
    const count = usePower(s, this.field, this.positions);
    if (!count)
      return this.tell(
        (s.fair.wind && s.scene === 1) || (s.fair.amber && s.scene === 3)
          ? '能力还在生效，稍后再用吧。'
          : '附近暂无合适的野菜，能量已保留。',
      );
    regrow(s, 0);
    this.emit('power', { count, v });
    return count;
  }
  collect(id, manual) {
    const s = this.s,
      p = this.field[id];
    if (!p || p.growth < 1 || p.work < 1) return;
    const type = p.type,
      quality = manual && s.fair.meal?.id === 4 ? Math.max(1, p.quality) : p.quality,
      first = !s.found.includes(type);
    const value = harvestPlant(s, this.field, id, this.positions, manual);
    if (value) {
      if (manual) {
        this.batch++;
        trailProgress(s, 'batch', this.batch);
        s.fair.best = Math.max(s.fair.best, this.batch);
      }
      advanceGuide(s, 'harvest');
      this.emit('cut', { type, quality, id, manual, value, first });
      if (this.full) {
        // A helper filling the very last space must not cancel a return trip,
        // a letter, or the walk to a photography spot.
        if (manual || this.active.length || this.aim !== null) this.cancel();
        this.emit('full', {});
      }
    }
  }
  advance(dt, { x = 0, z = 0, hold = false, chain = false } = {}) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const s = this.s,
      p = s.player;
    regrow(s, dt);
    tickClock(s, dt);
    const drive = (x || z) && s.tool >= 5 && hold;
    let moved = 0;
    if (x || z) {
      if (!drive || this.path.length) this.cancel();
      moved = movePlayer(s, x, z, dt);
      if (drive) {
        this.active = this.active.filter(
          (id) =>
            distance(this.positions[id], p) <= toolOf(s).reach &&
            segmentClear(s.scene, p, this.positions[id]),
        );
        if (!this.active.length) {
          this.aim = null;
          this.rhythm = null;
          this.batch = 0;
        }
      }
    } else if (this.path.length) moved = followPath(s, this.path, dt);
    p.moving = moved > 0.0001;
    if (!this.path.length && this.watching) {
      this.watching = false;
      this.emit('watch', {});
      return;
    }
    if (!this.path.length && this.exploring) {
      this.exploring = false;
      if (this.discover()) return;
    }
    if (!this.path.length && this.returning) {
      this.returning = false;
      if (this.near && bagCount(s)) {
        this.sell();
        return;
      } else if (!this.near) this.tell('路线被挡住了，请重新选择返程。');
    }
    if (chain && this.hasRoute && !x && !z && !this.path.length && !this.active.length) {
      const needDelivery = s.fair.tracked && bagCount(s) > 0 && this.orderPacked();
      if (this.full || needDelivery) {
        if (!this.home()) this.emit('idle', {});
        return;
      }
      if (this.aim === null && this.nearest() === null) {
        if (bagCount(s)) this.home();
        return;
      }
    }
    if (!this.path.length && !this.full && (!(x || z) || drive)) {
      if (!this.active.length && this.aim !== null) this.acquire();
      if (!this.active.length && (hold || chain)) {
        const wanted = chain && s.fair.tracked ? this.wanted() : [];
        const id = this.nearest({ inReach: true, wanted: wanted.length ? wanted : null });
        if (id !== null) {
          this.aim = id;
          this.batch = 0;
          this.acquire();
        } else if (chain && !drive && !this.seek(s.fair.tracked, true)) this.emit('idle', {});
      }
      if (this.active.length && !this.path.length) {
        for (const id of advanceDig(s, this.field, this.active, dt)) this.collect(id, true);
        this.active = this.active.filter((id) => this.field[id].growth >= 1);
        if (!this.active.length) {
          this.aim = null;
          this.batch = 0;
          this.rhythm = null;
        }
      }
    }
    for (const id of advanceWorker(s, this.field, [...this.active, this.aim], dt, this.positions))
      this.collect(id, false);
  }
  checkAwards() {
    for (const id of stamp(this.s)) this.emit('badge', { id });
  }
  get eta() {
    return this.active.reduce(
      (longest, id) => Math.max(longest, (1 - this.field[id].work) * digSeconds(this.s, this.field[id].type)),
      0,
    );
  }
}
