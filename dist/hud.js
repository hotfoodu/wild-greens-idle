import {
  CROPS,
  TOOLS,
  SCENES,
  QUALITIES,
  bagCount,
  bagValue,
  capacity,
  toolOf,
  digSeconds,
  growthSeconds,
} from './engine.js';
import { trailStatus } from './trails.js';
import { VILLAGERS, orderStatus, RECIPES, energyCost, suggestedDish } from './festival.js';
import { journeyGoal } from './progression.js';
import { MARKET } from './navigation.js';
import { icon } from './icons.js';
export const $ = (id) => document.getElementById(id);
export const fmt = (n) => Math.floor(n).toLocaleString('en-US');
export const clock = (seconds) => Math.floor(seconds / 60) + ' 分 ' + Math.floor(seconds % 60) + ' 秒';
export const art = (i) => `<i class="art" style="--col:${i % 4};--row:${Math.floor(i / 4)}"></i>`;
export const portrait = (id) =>
  `<i class="portrait" style="--p:${id}" role="img" aria-label="${VILLAGERS[id].name}"></i>`;
const svg = {
  reset: '<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.1 5.5-5.5 2.1 2.1-5.5Z" fill="currentColor"/>',
  menu: '<path d="M6 7h12M4 12h16M6 17h12" stroke-width="2.5"/>',
  sound: '<path d="M3 9v6h4l5 4V5L7 9Zm13-1q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9v6h4l5 4V5L7 9Zm13 1 5 5m0-5-5 5"/>',
  home: '<path d="M3 10h18l-2-6H5Zm2 0v10h14V10m-6 10v-6H9v6M9 4l-1 6m7-6 1 6" />',
  leaf: '<path d="M20 4C8 2 2 8 5 15c6 6 16 1 15-11ZM4 20 15 9m-6 6v-4m3 1h4"/>',
  wind: '<path d="M2 8h12a3 3 0 1 0-3-3M3 12h16a2 2 0 1 0-2-2M2 16h11a2 2 0 1 1-2 2"/>',
  drop: '<path d="M12 2C9 8 5 10 5 15a7 7 0 0 0 14 0C19 10 15 8 12 2Zm-3 13c0 2 1 3 3 3"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  moon: '<path d="M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z"/><circle cx="17" cy="7" r="1"/>',
};
export const glyph = (key) => `<svg viewBox="0 0 24 24" aria-hidden="true">${svg[key]}</svg>`;
function set(el, text) {
  if (el.textContent !== String(text)) el.textContent = text;
}
function html(el, content) {
  if (el._layout !== content) {
    el.innerHTML = content;
    el._layout = content;
  }
}
export function toast(message) {
  const item = document.createElement('p'),
    box = $('notice');
  item.textContent = message;
  if (box.lastElementChild?.textContent === message) return;
  while (box.children.length >= 2) box.firstElementChild.remove();
  box.append(item);
  setTimeout(() => item.remove(), 3450);
}
export function titleCard(name) {
  const el = $('sceneName');
  el.textContent = name;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(el.timeout);
  el.timeout = setTimeout(() => {
    el.textContent = '';
  }, 2540);
}
function promptFor(ex) {
  const s = ex.s,
    f = s.fair,
    n = bagCount(s),
    ready = s.coins >= 80;
  const journey = journeyGoal(s),
    q = orderStatus(s);
  if (!s.guide.hidden && s.guide.step < 4) {
    if (s.guide.step === 3 && q?.index === 0 && q.ready) {
      return {
        title: q.title,
        copy: '桂婶的食材齐了，交付能拿 12 金币和一碗热馄饨。',
        text: '交付委托',
        action: 'village',
        guide: true,
        label: '初到南坡　4 / 4',
        person: 0,
      };
    }
    const guides = [
      ['挖第一株荠菜', '点一株成熟野菜，走近后会自动挖取。', '去挖一株', 'seek'],
      ['装满一小篮', '已采 ' + n + ' / 6 株。按 Shift + F 连续找菜，再按一次停下。', '再采一株', 'seek'],
      [
        '把收获换成金币',
        '带回收购站，卖完就有 ' + fmt(s.coins + bagValue(s)) + ' 枚金币。',
        '回去售卖',
        'home',
      ],
      [
        '第一次升级',
        ready
          ? '背篓扩容要 80 金币，小铲要 120 金币。'
          : '再攒 ' + fmt(80 - s.coins) + ' 金币就能扩容，也可以攒 120 金币买小铲。',
        ready ? '选件装备' : s.coins + bagValue(s) >= 80 ? '回去售卖' : '继续采集',
        ready ? 'firstShop' : s.coins + bagValue(s) >= 80 ? 'home' : 'seek',
      ],
    ];
    const [title, copy, text, action] = guides[s.guide.step];
    return { title, copy, text, action, label: `初到南坡　${s.guide.step + 1} / 4`, guide: true, person: 0 };
  }
  if (q?.ready && f.tracked)
    return {
      title: q.title,
      copy: '备料齐了，去找' + VILLAGERS[q.scene].name + '交付。',
      text: '交付委托',
      action: 'village',
      label: '集市来信',
      person: q.scene,
    };
  if (!q)
    return {
      title: '今夜开席',
      copy: '回南坡收购站，和大家一起点亮这条街。',
      action: 'village',
      text: '赴春宴',
      label: '十份心意',
      person: 4,
    };
  if (f.tracked && q.land) {
    const items = q.items
      .map(
        (item) =>
          CROPS[item.type].name + ' ' + Math.min(item.qty, item.stored + item.packed) + '/' + item.qty,
      )
      .join(' · ');
    const needTool = !q.tools && q.deliver;
    return {
      title: q.title,
      copy: needTool ? '先购入' + TOOLS[q.tool].name : items,
      text: needTool
        ? '看看工具'
        : q.deliver || ex.full
          ? '回去售卖'
          : s.scene === q.scene
            ? '找食材'
            : '前往' + SCENES[q.scene].short,
      action: needTool
        ? 'shop'
        : q.deliver || ex.full
          ? 'home'
          : s.scene === q.scene
            ? 'seekOrder'
            : 'goOrder',
      label: VILLAGERS[q.scene].name + ' · ' + SCENES[q.scene].short + '来信',
      person: q.scene,
    };
  }
  if (journey) {
    const g = journey,
      canSell = !!n && s.coins + g.packed >= g.cost && !g.ready;
    return {
      title: g.name,
      copy: g.ready ? '金币够了，' + g.benefit : '还差 ' + fmt(g.remaining) + ' 金币 · ' + g.benefit,
      text: canSell || ex.full ? '回去售卖' : g.action,
      action: canSell || ex.full ? 'home' : 'journey',
      label: '下一步 · ' + fmt(g.cost) + ' 金币',
      person: null,
    };
  }
  return {
    title: '春山常在',
    copy: '还有新委托、料理和印章等待收集。',
    text: '翻开手记',
    action: 'book',
    label: '田野时光',
    person: null,
  };
}
export function createHUD() {
  let folded = false;
  $('resetView').innerHTML = glyph('reset');
  $('menu').innerHTML = glyph('menu');
  $('home').querySelector('i').innerHTML = glyph('home');
  function update(ex, options, hover, pad, auto) {
    const s = ex.s,
      used = bagCount(s),
      cap = capacity(s),
      rate = used / cap,
      section = SCENES[s.scene],
      v = VILLAGERS[s.scene],
      f = s.fair;
    html($('sound'), glyph(options.muted ? 'mute' : 'sound'));
    $('sound').setAttribute('aria-label', options.muted ? '开启声音' : '静音');
    set($('regionName'), section.name);
    set($('climate'), '第 ' + s.season + ' 春 · ' + section.weather.split(' · ')[0]);
    set($('wallet'), fmt(s.coins));
    set($('number'), used);
    set($('limit'), cap);
    set($('percent'), Math.round(rate * 100) + '%');
    $('fill').style.width = rate * 100 + '%';
    $('bag').classList.toggle('near', rate >= 0.85);
    $('bag').classList.toggle('full', rate >= 1);
    set($('value'), (ex.full ? '已满' : '待售') + ' · ' + fmt(bagValue(s)) + ' 金币');
    const task = promptFor(ex),
      box = $('objective');
    box.classList.toggle('collapsed', folded);
    html(
      box,
      `<div class="ribbon"><button data-do="fold">${task.label}</button><button class="fold" data-do="fold" aria-label="${folded ? '展开' : '收起'}任务">${folded ? '＋' : '−'}</button></div>` +
        (folded
          ? ''
          : `<button class="ask" data-do="${task.guide ? 'help' : task.person != null ? 'village' : 'journey'}">${task.person != null ? portrait(task.person) : ''}<span><strong>${task.title}</strong><p>${task.copy}</p></span></button><div class="actions"><button class="mission" data-do="${task.action}">${task.text}</button><button class="minor" data-do="${task.guide ? 'skip' : task.person != null ? 'village' : 'shop'}">${task.guide ? '跳过' : task.person != null ? '详情' : '小铺'}</button></div>`),
    );
    const eq = $('equipped');
    html(eq, s.tool === 1 ? art(14) : icon(toolOf(s).icon));
    $('tool').title = toolOf(s).name + ' · 一次 ' + toolOf(s).count + ' 株 · 打开小铺 T';
    $('tool').classList.toggle('alert', !!journeyGoal(s)?.ready);
    $('village').classList.toggle('alert', !!orderStatus(s)?.ready || (f.step === 10 && !f.ending));
    $('home').classList.toggle('ready', ex.full || (!!used && ex.near));
    set($('homeName'), ex.returning ? '取消返程' : used ? (ex.near ? '售卖' : '回去售卖') : '回集市');
    const btn = $('power'),
      cost = energyCost(s),
      full = f.energy[s.scene] >= cost;
    btn.hidden = !f.step;
    btn.classList.toggle('ready', full);
    btn.style.setProperty('--pct', 100 * Math.min(1, f.energy[s.scene] / cost) + '%');
    btn.title = v.effect;
    html(
      btn,
      `<i>${glyph(['leaf', 'wind', 'drop', 'sun', 'moon'][s.scene])}</i><span>${v.skill}<small>${full ? '就绪' : f.energy[s.scene] + ' / ' + cost}</small></span><kbd>Q</kbd>`,
    );
    const buffs = [],
      trail = trailStatus(s);
    const clue = $('clue'),
      ready = f.trails.records.findIndex((a, i) => trailStatus(s, i).ready);
    clue.hidden = !f.step || (!!trail.won && ready === -1) || (!s.guide.hidden && s.guide.step < 4);
    if (!clue.hidden) {
      const chosen = ready !== -1 ? trailStatus(s, ready) : trail;
      set(
        clue,
        chosen.ready
          ? '领取信物 · ' + chosen.gift
          : !chosen.open
            ? chosen.near
              ? '拾起信笺'
              : chosen.spot + ' · 寻找风铃'
            : chosen.name + '　' + chosen.progress + '/' + chosen.goal,
      );
      clue.dataset.do = chosen.ready
        ? 'gift:' + chosen.id
        : !chosen.open
          ? 'explore:' + chosen.id
          : 'letter:' + chosen.id;
      clue.classList.toggle('lit', chosen.ready || (chosen.near && !chosen.open));
      clue.title = chosen.open ? chosen.task : '前往' + chosen.spot + '寻找风铃';
    }
    $('book').classList.toggle('alert', ready !== -1);
    const dish = suggestedDish(s);
    const prep = $('prep');
    prep.hidden = dish < 0;
    if (dish >= 0) set(prep, (f.tasting[dish] ? '试吃 · ' : '厨房 · ') + RECIPES[dish].name);
    if (f.meal)
      buffs.push(
        RECIPES[f.meal.id].name + ' · ' + Math.ceil(f.meal.left) + (f.meal.id === 1 ? ' 秒' : ' 株'),
      );
    if (f.wind) buffs.push('轻身 ' + Math.ceil(f.wind) + ' 秒');
    if (f.amber) buffs.push('金穗 ' + f.amber + ' 株');
    html($('buffList'), buffs.map((x) => '<span>' + x + '</span>').join(''));
    const p = ex.active.length ? ex.field[ex.active[0]] : hover != null ? ex.field[hover] : null;
    set(
      $('action-info'),
      ex.exploring
        ? '正走向' + trail.spot
        : ex.returning
          ? '正往集市走 · ' + Math.ceil(Math.hypot(s.player.x + 5, s.player.z - 16)) + ' 米'
          : ex.active.length
            ? CROPS[p.type].name +
              '　' +
              (ex.active.length > 1 ? ex.active.length + ' 株　' : '') +
              ex.eta.toFixed(1) +
              ' 秒'
            : ex.path.length && ex.aim !== null
              ? '正在走近 ' + CROPS[ex.field[ex.aim].type].name
              : ex.full
                ? '竹篓已满，回去卖菜吧'
                : p
                  ? CROPS[p.type].name +
                    ' · ' +
                    (p.growth >= 1
                      ? QUALITIES[p.quality].name + ' · ' + digSeconds(s, p.type).toFixed(1) + ' 秒'
                      : '再生 ' + Math.ceil((1 - p.growth) * growthSeconds(s, p.type)) + ' 秒')
                  : '',
    );
    const timing = ex.timing,
      beat = $('beat');
    beat.hidden = !timing;
    if (timing) {
      beat.classList.toggle('lit', timing.open);
      beat.classList.toggle('hit', timing.used);
      set(
        beat.querySelector('b'),
        timing.used ? '巧劲加速' : timing.open ? '借力  ' + (pad ? 'A' : 'F') : '巧劲  ' + (pad ? 'A' : 'F'),
      );
    }
    set($('seek').querySelector('span'), timing?.open ? '借力' : '采集');
    $('seek').classList.toggle('precise', !!timing?.open);
    const loop = $('auto');
    loop.hidden = !auto && !s.cut;
    loop.classList.toggle('on', auto);
    loop.setAttribute('aria-pressed', String(auto));
    set(loop.querySelector('span'), auto ? '停止' : ex.hasRoute ? '自动往返' : '连采');
    loop.title = auto
      ? '停止工作 · Shift + F'
      : ex.hasRoute
        ? '自动采集，满筐或备齐食材后返程售卖 · Shift + F'
        : '自动走向成熟野菜，满筐停止 · Shift + F';
    set(
      $('quicktip'),
      auto
        ? ex.hasRoute
          ? ex.returning
            ? '卖完继续采集'
            : ex.active.length || ex.path.length
              ? '自动往返中 · 满筐回集市'
              : '等待野菜成熟'
          : '连续采集中 · 满筐停止'
        : timing && !timing.used && s.fair.finesse < 3
          ? '指针进入金色区间时再按一次采集，可以加速'
          : pad
            ? '左摇杆移动 · A 采集 · X 返程 · Y 小铺'
            : s.guide.step < 4 && !s.guide.hidden
              ? '点菜采集 · WASD 移动 · 中键转向'
              : toolOf(s).name + ' · 每次最多 ' + toolOf(s).count + ' 株',
    );
  }
  return {
    update,
    fold() {
      folded = !folded;
    },
    expand() {
      folded = false;
    },
  };
}
