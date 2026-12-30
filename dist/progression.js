import { TOOLS, SCENES, UPGRADES, price, bagCount, bagValue } from './engine.js';

export const GUIDE_STEPS = [
  {
    title: '挖出第一株野菜',
    copy: '点一株成熟野菜，角色会走近并挖取。也可 WASD 移动，按住空格挖身边的野菜。',
    action: '去采第一株',
    kind: 'harvest',
  },
  {
    title: '把春天装进背包',
    copy: '先采到 6 株，留意背包里的数量。野菜装进背包后，要售卖才会变成金币。',
    action: '再采一株',
    kind: 'harvest',
  },
  {
    title: '把收获换成金币',
    copy: '带着这一小篮回收购站。点击下方按钮自动步行返回，抵达后售卖；平时也可按 R。',
    action: '步行回去售卖',
    kind: 'return',
  },
  {
    title: '买下第一次升级',
    copy: '背包扩容需要 80 金币，小铲需要 120 金币。再采一趟，选择最想要的第一件升级。',
    action: '看看升级选择',
    kind: 'shop',
  },
];
const upgraded = (s) => s.ownedTools.length > 1 || Object.values(s.levels).some((n) => n > 0);
export function restoreGuide(s, raw = s.guide) {
  if (raw && Number.isInteger(raw.step) && raw.step >= 0 && raw.step <= 4)
    return { step: raw.step, hidden: !!raw.hidden };
  const step =
    upgraded(s) || s.season > 1
      ? 4
      : s.earned > 0
        ? 3
        : bagCount(s) >= 6
          ? 2
          : s.cut > 0 || bagCount(s) > 0
            ? 1
            : 0;
  return { step, hidden: step === 4 };
}
export function advanceGuide(s, event) {
  s.guide = restoreGuide(s);
  const before = s.guide.step;
  if (event === 'harvest') {
    if (s.guide.step === 0) s.guide.step = 1;
    if (s.guide.step === 1 && bagCount(s) >= 6) s.guide.step = 2;
  }
  if (event === 'sale' && s.earned > 0) s.guide.step = Math.max(s.guide.step, 3);
  if (event === 'upgrade' && upgraded(s)) s.guide.step = 4;
  return s.guide.step !== before;
}
const milestones = [
  ['tool', 1],
  ['basket', 1],
  ['soil', 1],
  ['tool', 2],
  ['scene', 1],
  ['helper', 1],
  ['tool', 3],
  ['scene', 2],
  ['basket', 2],
  ['tool', 4],
  ['scene', 3],
  ['drone', 1],
  ['tool', 5],
  ['scene', 4],
  ['tool', 6],
];
export function journeyGoal(s) {
  for (const [kind, id] of milestones) {
    const owned =
      kind === 'tool'
        ? s.ownedTools.includes(id)
        : kind === 'scene'
          ? s.ownedScenes.includes(id)
          : s.levels[kind] >= id;
    if (owned) continue;
    const cost = kind === 'tool' ? TOOLS[id].cost : kind === 'scene' ? SCENES[id].cost : price(s, kind),
      name = kind === 'tool' ? TOOLS[id].name : kind === 'scene' ? SCENES[id].name : UPGRADES[kind].name;
    const benefit =
      kind === 'tool'
        ? `同时采集 ${TOOLS[id].count} 株`
        : kind === 'scene'
          ? `探索新田野 · 售价 ×${SCENES[id].bonus}`
          : kind === 'basket'
            ? '一趟能装更多野菜'
            : kind === 'soil'
              ? '再生更快，优秀品质更多'
              : '帮你采集，收获共用背包';
    return {
      kind,
      id,
      cost,
      name,
      benefit,
      ready: s.coins >= cost,
      banked: s.coins,
      packed: bagValue(s),
      remaining: Math.max(0, cost - s.coins),
      progress: Math.min(1, s.coins / cost),
      action: kind === 'scene' ? '看看新田野' : kind === 'tool' ? '看看工具' : '看看升级',
    };
  }
  const key = Object.keys(UPGRADES).find((k) => s.levels[k] < UPGRADES[k].max);
  if (key)
    return {
      kind: key,
      id: s.levels[key] + 1,
      cost: price(s, key),
      name: UPGRADES[key].name,
      benefit: '继续照料属于你的田野',
      ready: s.coins >= price(s, key),
      banked: s.coins,
      packed: bagValue(s),
      remaining: Math.max(0, price(s, key) - s.coins),
      progress: Math.min(1, s.coins / price(s, key)),
      action: '看看升级',
    };
  return null;
}
