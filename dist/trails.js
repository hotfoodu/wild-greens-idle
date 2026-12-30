// Optional local errands have physical starting points and persist across seasons.
// Their rewards are sidegrades. Only one keepsake can be worn at a time.
export const TRAILS = [
  {
    x: 9.23,
    z: 0.13,
    name: '老井边的瓢',
    spot: '青瓦井',
    goal: 3,
    task: '在南坡亲手采到 3 株银星或金星野菜',
    hint: '找叶子上方闪着星星的植株，照料田野也能提升品质。',
    line: '井台边搁着一只旧木瓢，柄上刻着三颗小星星。桂婶说，只有把最好的春菜留给客人，星星才会亮起来。',
    end: '井水映出三颗星。桂婶把瓢上的小铜叶卸下来，替你系在背篓上。',
    gift: '铜叶',
    effect: '亲手采集加快 10%',
    tint: '#de7837',
  },
  {
    x: 14.38,
    z: -10.312,
    name: '桥那头的纸船',
    spot: '水车边',
    goal: 5,
    task: '在溪畔东岸亲手采 5 株野菜',
    hint: '过桥走到水车这一侧，沿河往南走，能看到成片的野菜。',
    line: '一只纸船困在水轮里。船底写着一行小字，谁能从东岸捎回五株春菜，就请他搭一次顺风船。',
    end: '阿湛笑着把湿漉漉的船放回溪里。顺风船载不动你，倒是船上的绳结能让人脚下生风。',
    gift: '水纹结',
    effect: '步行与返程速度提高 15%',
    tint: '#47aec9',
  },
  {
    x: -18.23,
    z: -11.486,
    name: '一刀四叶',
    spot: '西边竹亭',
    goal: 4,
    task: '在竹林亲手一批采入 4 株',
    hint: '带弧刃镰刀，在密集的菜丛中选一株，看看圈出的范围。',
    line: '青筠正把一条竹篾分成四条细丝。她说，想让四片叶子一起落入背篓，得从合适的方向挥镰。',
    end: '四片叶子落进篓里。青筠已把那几根细丝编成一只小燕子，牢牢扣在篓沿上。',
    gift: '竹燕',
    effect: '帮手的采集效率提高 18%',
    tint: '#80c459',
  },
  {
    x: -10.7,
    z: -4.96,
    name: '五色的田埂',
    spot: '风车下',
    goal: 5,
    task: '一次售卖中包含梯田的 5 种野菜',
    hint: '背篓里可以核对产地。同一品种不同品质只计一次。',
    line: '谷伯把风车扇叶刷了四种颜色，还差一种。他想看五种野菜摆在一起，让夕阳替他调色。',
    end: '风车上多了一抹红，原来是香椿芽尖的颜色。谷伯送了你一枚小风轮，说是能招来好买卖。',
    gift: '彩风轮',
    effect: '亲手采下的野菜单价增加 10%',
    tint: '#ffb62f',
  },
  {
    x: 3.68,
    z: 1.737,
    name: '萤火借光',
    spot: '荷塘木栈道',
    goal: 5,
    task: '在秘境亲手采到 5 株金星野菜',
    hint: '集满能量后使用星光引路，身旁五株成熟野菜就能点亮金星。',
    line: '阿萤把一盏空灯放在栈道尽头。她想让萤火虫留在山里，用五点金色的微光陪大家回家。',
    end: '空灯有了星光。阿萤把它挂在你的背篓上，起风时，灯里的星星比天上的还亮。',
    gift: '萤火灯',
    effect: '山野之力所需的手采株数减少 20%',
    tint: '#ae98fa',
  },
];
export function restoreTrails(raw) {
  const records = TRAILS.map(({ goal }, i) => {
    const src = raw?.records?.[i] || {};
    const progress =
      src.open && Number.isFinite(src.progress) ? Math.max(0, Math.min(goal, Math.floor(src.progress))) : 0;
    return { open: !!src.open, progress, won: progress === goal && !!src.won };
  });
  const selected = Number.isInteger(raw?.selected) && records[raw.selected]?.won ? raw.selected : -1;
  return { records, selected };
}
export const charm = (s, i) => s.fair?.trails?.selected === i && s.fair.trails.records[i]?.won;
export const atClue = (s, id = s.scene) =>
  s.scene === id && !!TRAILS[id] && Math.hypot(s.player.x - TRAILS[id].x, s.player.z - TRAILS[id].z) < 2.46;
export function discoverTrail(s, id) {
  const a = s.fair.trails.records[id];
  if (!a || a.open || !s.fair.step || !atClue(s, id)) return false;
  a.open = true;
  return true;
}
export function collectGift(s, id) {
  const a = s.fair.trails.records[id];
  if (!a || a.won || !a.open || a.progress < TRAILS[id].goal) return false;
  a.won = true;
  s.fair.trails.selected = id;
  return true;
}
export function wearGift(s, id) {
  if (id !== -1 && !s.fair.trails.records[id]?.won) return false;
  s.fair.trails.selected = id;
  return true;
}
export function trailProgress(s, event, value) {
  const id = event === 'sell' ? 3 : s.scene;
  const a = s.fair.trails.records[id],
    goal = TRAILS[id].goal;
  if (!a.open || a.progress >= goal) return null;
  if (event === 'cut') {
    if ((id === 0 && value > 0) || (id === 1 && s.player.x > 13.1) || (id === 4 && value === 2)) a.progress++;
  } else if (event === 'batch' && id === 2) a.progress = Math.max(a.progress, Math.min(goal, value));
  else if (event === 'sell')
    a.progress = Math.max(
      a.progress,
      Math.min(goal, new Set(s.bag.filter((item) => item.origin === 3).map((item) => item.type)).size),
    );
  return a.progress >= goal ? id : null;
}
export function trailStatus(s, id = s.scene) {
  const a = s.fair.trails.records[id],
    q = TRAILS[id];
  const enabled = !!s.fair.step && s.ownedScenes.includes(id),
    ready = a.progress >= q.goal && !a.won;
  return { ...a, ...q, id, enabled, ready, near: atClue(s, id), equipped: s.fair.trails.selected === id };
}
