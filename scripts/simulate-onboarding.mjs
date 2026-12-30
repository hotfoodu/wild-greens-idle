import fs from 'node:fs';
import { simulate } from './simulate-balance.mjs';

export function earlyRun(seed, firstBasket = true) {
  const r = simulate(seed, { duration: 1200, firstBasket });
  return {
    seed,
    firstHarvestSeconds: r.firstHarvestSeconds,
    firstSaleSeconds: r.firstSaleSeconds,
    firstUpgradeSeconds: r.events[0]?.at ?? null,
    trips: r.trips,
    harvested: r.harvested,
    travelMinutes: r.travelMinutes,
    emptyWaitSeconds: Math.round(r.waitMinutes * 60),
    tools: r.tools,
    scenes: r.scenes,
    levels: r.levels,
    purchases: r.events,
  };
}
if (process.argv[1]?.endsWith('simulate-onboarding.mjs')) {
  const seeds = [19731, 31, 104729, 71231, 91823],
    report = {
      method:
        '20 minutes of the actual engine at 0.2-second steps, with travel, capacity, timed harvesting, regrowth, quality, sales and ordered purchases. Guided runs sell the first six crops; regular runs return near capacity. No gift coins, offline, debug or prestige. This is a reproducible agent strategy, not a human enjoyment or retention measurement.',
      guided: seeds.map((s) => earlyRun(s)),
      regular: seeds.map((s) => earlyRun(s, false)),
    };
  fs.writeFileSync('reports/onboarding.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
