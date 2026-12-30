import {
  CROPS,
  TOOLS,
  SCENES,
  UPGRADES,
  bagCount,
  bagValue,
  toolOf,
  capacity,
  price,
  digSeconds,
  growthSeconds,
  qualityOdds,
  autoRate,
  springReward,
  multiplier,
} from './engine.js';
import { findHabitat } from './expedition.js';
import { WILDLIFE, photos } from './wildlife.js';
import { TRAILS, trailStatus } from './trails.js';
import {
  VILLAGERS,
  energyCost,
  ORDERS,
  orderStatus,
  RECIPES,
  progressFor,
  BADGES,
  SCARVES,
  dishStatus,
} from './festival.js';
import { SCARF_COLORS } from './actors.js';
import { TECHNIQUES } from './field-layout.js';
import { drawItemPreview } from './game-3d.js';
import { icon } from './icons.js';
import { $, fmt, clock, art, portrait, glyph } from './hud.js';

export const button = (label, action, style = 'primary', disabled = false, title = '') =>
  `<button class="${style}" data-do="${action}" ${disabled ? 'disabled' : ''} ${title ? 'title="' + title + '"' : ''}>${label}</button>`;
export const row = (...items) => `<div class="buttons">${items.join('')}</div>`;
const pill = (s) => `<span class="chip">${s}</span>`;
const section = (s) => `<h3 class="subhead">${s}</h3>`;
const canvas = (kind, id, w = 150, h = 120) =>
  `<canvas class="mini" data-model="${kind}" data-id="${id}" width="${w}" height="${h}"></canvas>`;
const priceText = (n) => `<span class="price">${art(6)}${fmt(n)}</span>`;
const note = (text) => `<p class="note">${text}</p>`;
const line = (label, text) => `<div class="line"><span>${label}</span><b>${text}</b></div>`;
function cupboard(s, id, needs) {
  return `<div class="ingredients">${progressFor(s, id, needs)
    .map(
      (p) => `<article class="${p.stored >= p.qty ? 'enough' : ''}">${canvas('crop', p.type, 110, 85)}
 <div><b>${CROPS[p.type].name}</b><span>${p.stored} / ${p.qty}${p.packed ? '　筐里 ' + p.packed : ''}</span></div></article>`,
    )
    .join('')}</div>`;
}
function toolRows(s) {
  return `<div class="rows">${TOOLS.map((t, id) => {
    const eq = s.tool === id,
      owned = s.ownedTools.includes(id),
      need = !owned && !s.ownedTools.includes(id - 1),
      short = !owned && s.coins < t.cost;
    return `<article class="store-row ${eq ? 'selected' : ''}"><button class="model-btn" data-do="model:tool:${id}" aria-label="查看${t.name}">${canvas('tool', id)}</button><div><h3>${t.name} ${pill(t.count + ' 株')}</h3><p>${TECHNIQUES[id]} · 速度 ×${t.speed.toFixed(2)}</p>${need ? '<small>需要先买' + TOOLS[id - 1].name + '</small>' : short ? '<small>还差 ' + fmt(t.cost - s.coins) + ' 金币</small>' : ''}</div>
  ${button(eq ? '使用中' : owned ? '装备' : priceText(t.cost), 'equip:' + id, eq ? 'current' : owned ? 'secondary' : 'primary', eq || need || short, '装备' + t.name)}</article>`;
  }).join('')}</div>`;
}
function upgrades(s, keys) {
  const lv = s.levels;
  const descriptions = {
    basket:
      `一趟能装 ${capacity(s)} 株` +
      (lv.basket < 5
        ? '，下一级 ' + capacity({ ...s, levels: { ...lv, basket: lv.basket + 1 } }) + ' 株'
        : ''),
    soil: `成熟时银星概率 ${Math.round(qualityOdds(s).silver * 100)}%，金星 ${(qualityOdds(s).gold * 100).toFixed(1)}%。每级增加 10% 生长速度。`,
    helper: '帮忙挖菜，每级加 0.36 挖取效率。',
    sheep: '嗅出附近的野菜，每级加 0.75 挖取效率。',
    drone: '从空中帮忙收集，每级加 1.60 挖取效率。',
  };
  return `<div class="rows">${keys
    .map((key) => {
      const u = UPGRADES[key],
        cost = price(s, key),
        max = cost === Infinity;
      const kind = key === 'basket' ? 'basket' : 'helper';
      return `<article class="store-row roomy">
   ${key === 'soil' ? art(4) : `<button class="model-btn" data-do="model:${kind}:${key}" aria-label="查看${u.name}">${canvas(kind, key)}</button>`}
   <div><h3>${u.name} ${pill(lv[key] + ' / ' + u.max)}</h3><p>${descriptions[key]}</p><div class="tiers">${Array.from({ length: u.max }, (_, j) => `<i class="${j < lv[key] ? 'on' : ''}"></i>`).join('')}</div>${!max && s.coins < cost ? '<small>还差 ' + fmt(cost - s.coins) + ' 金币</small>' : ''}</div>
   ${button(max ? '已满级' : priceText(cost), 'upgrade:' + key, max ? 'current' : 'primary', max || s.coins < cost, '升级' + u.name)}</article>`;
    })
    .join('')}</div>`;
}
function orderPage(ex) {
  const s = ex.s,
    f = s.fair,
    q = orderStatus(s);
  if (!q)
    return `<div class="hero-note">${art(7)}<h3>等你回来，咱们就开席</h3><p>五座摊子都准备好了。回青山村南坡的收购站，点亮整条街的灯。</p></div>${row(button(s.scene !== 0 ? '回南坡' : ex.near ? '点灯开席' : '走到收购站', s.scene !== 0 ? 'travel:0' : ex.near ? 'fest' : 'home'))}`;
  const v = VILLAGERS[q.scene],
    more = f.ending > 0;
  const step = more ? '加单 · ' + (f.repeat + 1) : '委托 ' + (f.step + 1) + ' / 10';
  const stage =
    f.step % 2 === 0
      ? '学会 ' + RECIPES[q.scene].name
      : '搭起 ' + v.stall + ' · ' + SCARVES[q.scene + 1] + '领巾';
  let action = 'seekOrder',
    label = '去找食材';
  if (q.ready) {
    action = 'claim:' + q.index;
    label = '交付委托';
  } else if (!q.land) {
    action = 'map:' + q.scene;
    label = '查看' + v.place;
  } else if (!q.tools) {
    action = 'shop';
    label = '看看' + TOOLS[q.tool].name;
  } else if (q.deliver || ex.full) {
    action = 'home';
    label = '回去售卖';
  } else if (s.scene !== q.scene) {
    action = 'goOrder';
    label = '去' + v.place;
  }
  return `<div class="letter"><div>${portrait(q.scene)}<span>${v.name}</span></div><div><small>${v.job}　·　${step}</small><h3>${q.title}</h3><p>${q.line}</p></div></div>
 ${section(v.place + '备料间')}
 ${cupboard(s, q.scene, q.need)}
 ${q.tools ? '' : note('还需要拥有' + TOOLS[q.tool].name + '。')}
 ${note('在' + v.place + '采菜，卖给任意收购站。你照常拿金币，食材会按产地存进备料间。')}
 <div class="reward">${priceText(q.coins)} <b>${more ? '为老街添一桌菜' : stage}</b></div>
 ${row(button(f.tracked ? '取消追踪' : '追踪食材', 'track', 'secondary'), button(label, action))}
 ${more ? row(button('重温春宴', 'ending', 'secondary')) : ''}`;
}
function kitchen(s) {
  const f = s.fair;
  return (
    note('食材来自各地收购站。做菜和交付会消耗同一份库存。料理可在任何地点享用，同时只能享用一道。') +
    (f.meal
      ? `<div class="reward">${art(8 + f.meal.id)}<b>${RECIPES[f.meal.id].name} · 剩余 ${Math.ceil(f.meal.left)} ${f.meal.id === 1 ? '秒' : '株'}</b></div>`
      : '') +
    `<div class="dishes">${RECIPES.map((d, id) => {
      const { open, ready, tasting, reserved } = dishStatus(s, id),
        have = progressFor(s, id, d.need);
      return `<article class="dish ${open ? '' : 'locked'}">${art(8 + id)}<div><h3>${d.name} ${f.cooked[id] ? pill('做过 ' + f.cooked[id] + ' 次') : ''}</h3><p>${d.effect}</p>
   <small>${tasting ? '村民送的第一份，试吃不耗库存' : open ? VILLAGERS[id].place + ' · ' + have.map((i) => CROPS[i.type].name + ' ' + i.stored + '/' + i.qty).join('　') : '完成委托「' + ORDERS[id * 2].title + '」解锁'}</small></div>${button(open ? (ready ? (tasting ? '试吃一份' : reserved ? '用预留食材' : '做一道') : '去备料') : '未学会', ready ? 'cook:' + id : 'ingredient:' + id, ready ? 'primary' : 'secondary', !open)}</article>`;
    }).join('')}</div>`
  );
}
function village(s) {
  const f = s.fair;
  return (
    `<div class="streets">${VILLAGERS.map((v, i) => `<article class="${f.step >= i * 2 + 2 ? 'built' : ''}">${portrait(i)}<div><h3>${v.stall} ${pill(f.step >= 2 + i * 2 ? '已建成' : '筹备中')}</h3><p>${v.name} · ${v.job}　${v.place}</p><small>${f.step >= 2 + i * 2 ? ORDERS[i * 2 + 1].done : '在' + v.place + '完成两次委托后建成'}</small></div></article>`).join('')}</div>` +
    section('领巾配色') +
    `<div class="swatches">${SCARVES.map((name, i) => button(`<i style="background:${SCARF_COLORS[i]}"></i>${name}`, 'scarf:' + i, i === f.scarf ? 'current' : 'secondary', i > Math.floor(f.step / 2))).join('')}</div>` +
    note('每建成一座摊子可解锁一条新领巾。茶座解锁自动往返，竹编工坊让步行速度永久提升 10%。') +
    row(button('去看集市', 'visit', 'primary'), f.ending ? button('重温春宴', 'ending', 'secondary') : '')
  );
}
function trails(s) {
  const f = s.fair;
  return (
    note('在地图上找到彩色风铃，靠近后读信。完成心愿即可在手记里领取信物，佩戴一件，换季保留。') +
    '<div class="trails">' +
    TRAILS.map((_, id) => {
      const a = trailStatus(s, id);
      const caption = a.equipped
        ? '佩戴中'
        : a.won
          ? '已收藏'
          : a.ready
            ? '可领取'
            : a.open
              ? a.progress + ' / ' + a.goal
              : !a.enabled
                ? '尚未开放'
                : '待发现';
      const task = !a.enabled
        ? '完成桂婶的第一份委托并解锁当地后开放。'
        : !a.open
          ? '去' + a.spot + '寻找一枚风铃。'
          : a.won
            ? a.end
            : a.task + '。' + a.hint;
      const option = !a.enabled
        ? 'map:' + id
        : a.won
          ? 'wear:' + (a.equipped ? -1 : id)
          : a.ready
            ? 'gift:' + id
            : a.open
              ? 'letter:' + id
              : 'explore:' + id;
      const label = !a.enabled
        ? '看地图'
        : a.won
          ? a.equipped
            ? '摘下'
            : '佩戴'
          : a.ready
            ? '领取'
            : a.open
              ? '读信'
              : a.near
                ? '拾起信笺'
                : '带我去';
      return `<article class="trail ${a.won ? 'won' : ''}"><span class="token" style="--tint:${a.tint}">${art([4, 2, 0, 6, 7][id])}</span>
  <div><h3>${a.name} ${pill(caption)}</h3><small>${SCENES[id].short} · ${a.spot}</small><p>${task}</p>
  <b>${a.gift} · ${a.effect}</b></div>${button(label, option, a.enabled && (a.ready || !a.open) ? 'primary' : 'secondary')}</article>`;
    }).join('') +
    '</div>'
  );
}
function trailLetter(s, id) {
  const a = trailStatus(s, id);
  const onSite = s.scene === id;
  return (
    `<div class="hero-note">${portrait(id)}<p>${a.won ? a.end : a.line}</p>${!a.won ? '<p><b>' + a.task + '　' + a.progress + ' / ' + a.goal + '</b></p>' + note(a.hint) : ''}
 <div class="reward">${art([4, 2, 0, 6, 7][id])}<b>${a.gift} · ${a.effect}</b></div></div>` +
    row(
      button('山野信物', 'trails', 'secondary'),
      a.ready
        ? button('领取并佩戴', 'gift:' + id)
        : !onSite && !a.won
          ? button('前往' + SCENES[id].short, 'travel:' + id)
          : button('回到田野', 'close'),
    )
  );
}
function maps(s, chosen, images) {
  const id = Number.isInteger(chosen) ? chosen : s.scene,
    d = SCENES[id],
    v = VILLAGERS[id],
    current = s.scene === id,
    owned = s.ownedScenes.includes(id);
  return `<div class="map-grid"><div class="places">${SCENES.map((region, i) => `<button data-do="map:${i}" class="place ${id === i ? 'selected' : ''}" aria-pressed="${i === id}"><span class="scene-thumb" style="background-image:url(${images[i]})"></span><span><b>${region.name}</b><small>${i === s.scene ? '正在这里' : s.ownedScenes.includes(i) ? '已解锁' : fmt(region.cost) + ' 金币'}</small></span></button>`).join('')}</div>
 <div class="postcard"><img src="${images[id]}" alt="${d.name}实景"><div class="postcopy"><h3>${d.name} ${pill('售价 ×' + d.bonus)}</h3>
 <p>${d.subtitle}</p><small>${d.crops.map((i) => CROPS[i].name).join(' · ')}</small><div class="local-power"><b>${v.skill} · 手采 ${energyCost(s, id)} 株</b><p>${v.effect}</p></div>
 ${owned && s.fair.step ? button(TRAILS[id].spot + ' · ' + (s.fair.trails.records[id].open ? '查看信物' : '寻找风铃'), s.fair.trails.records[id].open ? 'trails' : 'explore:' + id, 'secondary trail-link') : ''}
 ${button(current ? '正在这里' : owned ? '前往' + d.short : s.coins >= d.cost ? '解锁并前往　' + fmt(d.cost) : '还差 ' + fmt(d.cost - s.coins) + ' 金币', 'travel:' + id, 'primary', current || (!owned && s.coins < d.cost))}</div></div></div>`;
}
function collection(s) {
  return `<div class="collection">${CROPS.map((c, i) => {
    const known = s.found.includes(i),
      areas = SCENES.filter((v) => v.crops.includes(i)).map((a) => a.short);
    return `<button class="specimen ${known ? '' : 'unknown'}" data-do="model:crop:${i}">${canvas('crop', i, 233, 170)}<h3>${c.name}</h3><span>${known ? '已挖 ' + fmt(s.counts[i]) + ' 株' : s.earned < c.unlock ? '本季收获 ' + fmt(c.unlock) + ' 金币' : '尚未采到'}</span><small>${areas.join(' · ')}</small></button>`;
  }).join('')}</div>`;
}
function bagPane(ex) {
  const s = ex.s,
    n = bagCount(s),
    cap = capacity(s),
    price = bagValue(s);
  return (
    `<div class="bag-intro">${art(0)}<div><h3>${n} / ${cap} 株　${pill('剩余 ' + (cap - n) + ' 株')}</h3><span class="meter"><i style="width:${(100 * n) / cap}%"></i></span>
 <b>售出可得 ${priceText(price)}</b></div>
 ${button(ex.near ? '全部售卖' : '回去售卖', 'home', 'primary', !n)}</div>` +
    upgrades(s, ['basket']) +
    section('本趟收获') +
    (n
      ? `<div class="inventory">${s.bag.map((i) => `<article>${canvas('crop', i.type, 100, 80)}<div><b>${['', '银星 ', '金星 '][i.quality]}${CROPS[i.type].name} × ${i.qty}</b><small>${SCENES[i.origin].short} · 每株 ${fmt(i.unitValue)} 金币</small></div>${priceText(i.qty * i.unitValue)}</article>`).join('')}</div>`
      : note('还没装进野菜。去摘一株试试。')) +
    note('采下时锁定单价。换季保留图鉴和委托进度，满级时间按当季记录。')
  );
}
function album(s) {
  return (
    note(
      '每个地方都有一位小邻居。点「去寻找」会带你走到附近，调整镜头后按 F 或点「拍进手记」。每种动物留一张相片，重拍会替换，换季保留。',
    ) +
    '<div class="album">' +
    WILDLIFE.map((animal, id) => {
      const saved = s.fair.album[id],
        open = s.ownedScenes.includes(id);
      const frame = saved
        ? `<button class="snapshot" data-do="memory:${id}"><img alt="${animal.name}" src="${saved.image}"></button>`
        : `<div class="snapshot empty">${open ? '·　？　·' : '未到访'}</div>`;
      return `<article>${frame}<div><h3>${animal.name}</h3><small>${SCENES[id].short}${saved ? ' · 第 ' + saved.season + ' 春' : ''}</small><p>${saved ? animal.line : animal.hint}</p></div>${button(!open ? '看地图' : saved ? '再会' : '去寻找', 'watch:' + id, saved || !open ? 'secondary' : 'primary')}</article>`;
    }).join('') +
    '</div>'
  );
}
function scrapbook(s) {
  const f = s.fair;
  return (
    `<div class="stamp-grid">${BADGES.map(([name, how], i) => `<article class="stamp ${f.stamps.includes(i) ? 'won' : ''}">${art([4, 6, 14, 0, 1, 2, 15, 11, 3, 6, 5, 7, 8, 13, 15, 2, 14, 3][i])}<div><h3>${name}</h3><small>${how}</small></div></article>`).join('')}</div>` +
    note('这些是存档内的纪念章。')
  );
}
function stats(s) {
  return (
    `<div class="stats">${line('本季游玩', clock(s.playSeconds))}${line('本季收获', fmt(s.earned) + ' 金币')}${line('历季收入', fmt(s.total) + ' 金币')}${line('本季挖取', fmt(s.cut) + ' 株')}${line('普通 · 银星 · 金星', s.qualityCounts.map(fmt).join(' · '))}${line('历季巧劲', fmt(s.fair.finesse) + ' 次')}${line('历季交易', fmt(s.fair.sales) + ' 趟')}${line('首次开席', s.fair.ending ? clock(s.fair.ending) : '筹备中')}${line('本季全部满级', s.completedAt ? clock(s.completedAt) : '尚在路上')}${line('永久春意', s.spring + ' 点 · 收益 +' + s.spring * 10 + '%')}</div>` +
    row(button('春风吹又生 · 换季', 'season', 'secondary'))
  );
}
function settings(opts) {
  const range = (key, name, min = 0, max = 100) =>
    `<label class="line"><b>${name}</b><input type="range" min="${min}" max="${max}" value="${opts[key]}" data-key="${key}"><output>${opts[key]}%</output></label>`;
  const toggle = (key, name) =>
    `<label class="line"><b>${name}</b><input type="checkbox" data-key="${key}" ${opts[key] ? 'checked' : ''}></label>`;
  const select = (key, name, entries) =>
    `<label class="line"><b>${name}</b><select data-key="${key}">${entries.map(([v, k]) => `<option value="${v}" ${opts[key] === v ? 'selected' : ''}>${k}</option>`).join('')}</select></label>`;
  return (
    `<div class="settings">${section('画面与操作')}${select('quality', '画质', [
      ['low', '流畅 · 简化阴影'],
      ['normal', '均衡'],
      ['high', '精细'],
    ])}${select('fps', '帧率上限', [
      [30, '30 帧'],
      [60, '60 帧'],
      [120, '120 帧'],
    ])}${range('sensitivity', '旋转灵敏度', 30, 180)}${select('scale', '界面大小', [
      [90, '90%'],
      [100, '100%'],
      [110, '110%'],
      [120, '120%'],
    ])}${toggle('reduced', '减少动态效果')}${toggle('contrast', '高对比界面')}${toggle('hold', '按空格切换连续采集')}${toggle('autoPause', '切换窗口时暂停')}${section('声音')}${toggle('muted', '全部静音')}${range('music', '配乐')}${range('effects', '音效')}${range('ambience', '环境声')}</div>` +
    row(button('全屏 / 窗口', 'fullscreen', 'secondary'), button('完成', 'close'))
  );
}
function slots(store) {
  return (
    `<div class="slots">${[0, 1, 2]
      .map((i) => {
        const record = store.info(i),
          save = record.current || record.backup;
        return `<article class="store-row ${store.slot === i ? 'selected' : ''}">${art(i === store.slot ? 13 : 3)}<div><h3>存档 ${i + 1}　${store.slot === i ? pill('当前') : ''}</h3><p>${save ? '第 ' + save.season + ' 春 · ' + SCENES[save.scene].name + ' · ' + fmt(save.coins) + ' 金币' : record.damaged ? '读取异常 · 请导入备份' : '空白田野'}</p><small>${save ? new Date(save.savedAt).toLocaleString('zh-CN', { hour12: false }) : '从一双手开始'}</small></div>
  ${button(save ? '继续' : '新游戏', 'slot:' + i, 'primary', record.damaged && !save)}</article>`;
      })
      .join('')}</div>` +
    section('当前存档') +
    row(
      button('导出', 'export', 'secondary', !store.info().current && !store.warning),
      button('导入', 'import', 'secondary'),
      button('恢复备份', 'restore', 'secondary', !store.info().backup),
      button('重开', 'reset', 'danger'),
    ) +
    note(store.warning || '每五秒自动保存，定期保留上一份进度。导入、重开和恢复前也会备份当前存档。')
  );
}

const help = () => `<div class="help-grid">
 <section>${art(4)}<h3>采集与步行</h3><p>点野菜走近并挖一批。点地面步行，也可用 WASD 或方向键移动。F 采身边一批，按住空格连续挖身边成熟的菜。换目标会保留进度。首次卖菜后，指针进入金色段时再按 F、手柄 A 或点采集可借力加速。不按也会自然完成。</p></section>
 <section>${art(0)}<h3>收获与售卖</h3><p>R 走回收购站并自动售卖，再按一次取消。靠近摊位时 E 售卖。B 查看背篓和扩容。银星和金星的售价分别为普通的 1.6 和 2.5 倍。</p></section>
 <section>${art(1)}<h3>准备春日集市</h3><p>J 打开集市，卖出的菜会留给当地备料间。交付村民委托可以修缮摊位。厨房也使用这些食材。能力充满后按 Q 施放，助手不增加能量。K 打开厨房，L 查看山野信物。</p></section>
 <section>${art(2)}<h3>探索山野</h3><p>M 选地图，T 开小铺，G 看手记。中键或右键拖动旋转，滚轮缩放，C 回正。U/O 左右转向，I/Y 俯仰，减号和等号缩放。P 进入摄影，拖动环视。Esc 暂停或返回。F11 全屏。</p></section>
 <section>${art(14)}<h3>轻松操作</h3><p>触屏可用左摇杆移动、单指点菜、双指缩放和旋转。设置里可切换空格连采。点连采或按 Shift + F 切换自动找菜，X 取消。茶座建成后连采升级为自动往返，满筐回去卖菜。手动移动、打开菜单或交齐追踪委托时停止。</p></section>
 <section>${art(15)}<h3>手柄与键盘</h3><p>标准手柄左摇杆步行，右摇杆调镜头。A 采集，X 返程，Y 小铺，B 取消。肩键打开集市和地图，方向键下切换连采，Start 暂停。方向键选菜单，A 确认。键盘可用 Tab 和回车。</p></section>
</div>${note('游戏中野菜和料理为虚构玩法，请勿据此辨认或食用现实中的野生植物。')}`;
function model(kind, id, s) {
  const crop = kind === 'crop',
    tool = kind === 'tool';
  const item = crop ? CROPS[id] : tool ? TOOLS[id] : UPGRADES[id];
  let copy = item?.desc ?? '升级后可以在田野中看到它。';
  if (crop)
    copy += `<br>基础售价 ${fmt(item.value)} 金币 · 挖取 ${item.dig} 秒 · 再生 ${item.regen} 秒<br>出没于 ${SCENES.filter(
      (v) => v.crops.includes(id),
    )
      .map((a) => a.name)
      .join('、')}。`;
  let find = '';
  if (crop) {
    const h = findHabitat(s, id),
      name = SCENES[h.scene]?.short;
    const home = bagCount(s) >= capacity(s);
    if (h.kind === 'income') copy += '<br>本季再收入 ' + fmt(h.remaining) + ' 金币后出现。';
    else if (h.kind === 'map') find = button('查看' + name, 'map:' + h.scene);
    else if (h.kind === 'growing') copy += '<br>' + name + '的下一株还需 ' + h.secs + ' 秒成熟。';
    else if (h.kind === 'absent') copy += '<br>暂未长出。采掉一些其他野菜，等新芽冒出来。';
    else {
      if (h.kind === 'ripe') copy += '<br>' + name + '已有 ' + h.ripe + ' 株成熟。';
      find = home
        ? button('背篓已满 · 回去售卖', 'home')
        : button((s.scene === h.scene ? '' : '去' + name) + '找一株', 'forage:' + id);
    }
  }
  if (tool) copy += `<br>触及 ${item.reach} 米 · 速度 ×${item.speed} · ${TECHNIQUES[id]}`;
  return (
    `<div class="item-detail">${canvas(kind, id, 740, 412)}<p>${copy}</p></div>` +
    row(
      button(
        '返回',
        crop ? 'book' : tool ? 'shop' : kind === 'basket' ? 'land' : 'crew',
        find ? 'secondary' : 'primary',
      ),
      find,
    )
  );
}
const heading = {
  shop: ['田间小铺', '一件趁手的工具'],
  land: ['田间小铺', '让收获多一点'],
  crew: ['田间小铺', '一起上山'],
  village: ['春日集市', '村民来信'],
  kitchen: ['春日集市', '灶上正暖'],
  street: ['春日集市', '老街记事'],
  book: ['山野手记', '植物图鉴'],
  badges: ['山野手记', '纪念章'],
  stats: ['山野手记', '归来时的收获'],
  bag: ['随身背篓', '装进春天'],
  map: ['山野地图', '五处春光'],
  settings: ['设置', '按你的习惯来'],
  slots: ['选择存档', '本机进度'],
  help: ['玩法与操作', '田野小贴士'],
  pause: ['歇一会儿', '游戏已暂停'],
  credits: ['制作名单', '这一季，有你真好'],
  ending: ['春山赴集', '灯火已亮'],
  season: ['春风吹又生', '下一季'],
  model: ['物品', '山野手记'],
};
const groups = [
  [
    ['shop', '工具'],
    ['land', '背篓与土地'],
    ['crew', '帮手'],
  ],
  [
    ['village', '委托'],
    ['kitchen', '厨房'],
    ['street', '建设与装扮'],
  ],
  [
    ['book', '野菜'],
    ['trails', '信物'],
    ['album', '相册'],
    ['badges', '纪念章'],
    ['stats', '记录'],
  ],
];
export function createPanels({ getRun, store, options, images, resetInputs, onPause }) {
  const dialog = $('modal'),
    page = $('page');
  let current = '',
    origin = '',
    parent = '';
  function close() {
    if (dialog.open) {
      dialog.close();
      $('game').append($('notice'));
      onPause(false);
    }
  }
  function show(name, html, custom = null, small = false) {
    const [title, extra] = custom || heading[name];
    const tabs = groups.find((g) => g.some(([key]) => key === name));
    const top = current === name && dialog.open ? page.scrollTop : 0;
    if (!dialog.open) {
      origin = name;
      resetInputs();
      $('notice').replaceChildren();
      onPause(true);
      dialog.append($('notice'));
    }
    if (name === 'model' || name === 'confirm') parent = current;
    const focused = dialog.open ? document.activeElement?.dataset?.do : null;
    current = name;
    dialog.dataset.kind = name;
    dialog.classList.toggle('compact', small);
    $('modalTitle').textContent = title;
    $('eyebrow').textContent = extra;
    $('funds').innerHTML =
      !small && ['shop', 'land', 'crew', 'map', 'bag', 'village', 'kitchen'].includes(name)
        ? priceText(getRun().s.coins)
        : '';
    $('tabs').hidden = !tabs;
    $('tabs').innerHTML = tabs
      ? tabs.map(([key, label]) => button(label, key, key === name ? 'selected' : '')).join('')
      : '';
    page.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    page.scrollTop = top;
    const focusButton = [...dialog.querySelectorAll('button:not(:disabled)')].find(
      (b) => b.dataset.do === focused,
    );
    if (focusButton) focusButton.focus({ preventScroll: true });
    else if (small) page.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
    else dialog.querySelector('.close')?.focus({ preventScroll: true });
    for (const c of page.querySelectorAll('[data-model]')) {
      const id = c.dataset.id;
      drawItemPreview(c, c.dataset.model, /^[0-9]+$/.test(id) ? Number(id) : id);
    }
  }
  function open(name, arg, extra) {
    const ex = getRun(),
      s = ex.s,
      f = s.fair;
    if (name === 'shop') show(name, toolRows(s) + note('逐级购买，全季可换用。点击模型放大查看。'));
    else if (name === 'land')
      show(
        name,
        upgrades(s, ['basket', 'soil']) +
          note('六档容量为 18、39、66、99、138、183 株。再次成熟时会按最新的土壤等级抽取品质。'),
      );
    else if (name === 'crew')
      show(
        name,
        upgrades(s, ['helper', 'sheep', 'drone']) +
          note(
            '帮手共用背篓，满筐会休息。按荠菜估算每秒采集 ' +
              autoRate(s).toFixed(2) +
              ' 株。离线收集最多计算 2 小时，限一筐，不自动售卖。',
          ),
      );
    else if (name === 'village') show(name, orderPage(ex));
    else if (name === 'kitchen') show(name, kitchen(s));
    else if (name === 'street')
      show(name, village(s), ['春日集市', '老街建设　' + Math.floor(f.step / 2) + ' / 5']);
    else if (name === 'trails')
      show(name, trails(s), [
        '山野手记',
        '山野信物　' + f.trails.records.filter((a) => a.won).length + ' / 5',
      ]);
    else if (name === 'letter')
      show(name, trailLetter(s, arg), [TRAILS[arg].name, VILLAGERS[arg].name + '的心愿'], true);
    else if (name === 'book')
      show(name, collection(s), ['山野手记', '野菜图鉴　' + s.found.length + ' / 12']);
    else if (name === 'album') show(name, album(s), ['山野手记', '山野相册　' + photos(s) + ' / 5']);
    else if (name === 'memory' && s.fair.album[arg]) {
      const animal = WILDLIFE[arg],
        p = s.fair.album[arg];
      show(
        name,
        `<div class="photo-full"><img src="${p.image}" alt="${animal.name}"><p>${animal.line}</p></div>` +
          row(button('返回相册', 'album', 'secondary'), button('再去看看', 'watch:' + arg)),
        [animal.name, '第 ' + p.season + ' 春 · ' + SCENES[arg].name],
        true,
      );
    } else if (name === 'badges')
      show(name, scrapbook(s), ['山野手记', '纪念章　' + f.stamps.length + ' / ' + BADGES.length]);
    else if (name === 'stats') show(name, stats(s));
    else if (name === 'map') {
      const id = Number.isInteger(arg) ? arg : s.scene;
      show(name, maps(s, id, images), ['山野地图', '已解锁　' + s.ownedScenes.length + ' / 5']);
      if (innerWidth < 690)
        page.querySelector('.place.selected')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else if (name === 'bag') show(name, bagPane(ex));
    else if (name === 'slots') show(name, slots(store));
    else if (name === 'settings') show(name, settings(options));
    else if (name === 'model') {
      const item = arg === 'crop' ? CROPS[extra] : arg === 'tool' ? TOOLS[extra] : UPGRADES[extra];
      show(name, model(arg, extra, s), [item.name, arg === 'crop' ? item.latin : '物品细节']);
    } else if (name === 'help')
      show(name, help() + row(button('重看新手引导', 'review', 'secondary'), button('知道了', 'close')));
    else if (name === 'pause')
      show(
        name,
        `<div class="pause-list">${button('继续游戏', 'close')}${button('摄影模式', 'observe', 'secondary')}${button('设置', 'settings', 'secondary')}${button('存档管理', 'slots', 'secondary')}${button('玩法与操作', 'help', 'secondary')}${button('保存并回标题', 'title', 'secondary')}${window.greensDesktop ? button('保存并退出', 'quit', 'secondary') : ''}</div>${note(store.warning || '存档 ' + (store.slot + 1) + ' · ' + SCENES[s.scene].name + ' · ' + clock(s.playSeconds))}`,
        null,
        true,
      );
    else if (name === 'credits')
      show(
        name,
        `<div class="hero-note">${art(13)}<h3>野菜割不完 · 春山赴集</h3><p>感谢每一位愿意弯下腰，看看小小野菜的人。</p></div><div class="credits">${line('创意与制作', '野菜割不完')}${line('三维引擎', 'Three.js · MIT')}${line('书法字体', '马善政 · SIL OFL 1.1')}${line('插画与图标', 'OpenAI ImageGen')}${line('配乐与环境音', 'OpenAI Sound')}${line('程序与模型协作', 'OpenAI Codex')}</div>${note('开源声明见随附许可证。人物与故事均属虚构。')}${row(button('返回', 'close'))}`,
        null,
        true,
      );
    else if (name === 'season') {
      const n = springReward(s);
      show(
        name,
        `<div class="hero-note">${art(4)}<h3>${n ? '春意 +' + n : '再攒 ' + fmt(18000 - s.earned) + ' 金币'}</h3><p>${n ? '下季永久收益加成 ' + (s.spring + n) * 10 + '%。' : '本季累计收获 18,000 金币后才能换季。'}</p></div>${note('换季保留地图、图鉴、相册、信物、委托进度、摊位、配色和纪念章。金币、工具、升级、背篓、备料间和临时效果会重置。')}${row(button('留在这一季', 'stats', 'secondary'), button('确认换季', 'prestige', 'primary', !n))}`,
        null,
        true,
      );
    } else if (name === 'ending') {
      show(
        name,
        `<div class="finale"><div class="cast">${VILLAGERS.map((v, i) => portrait(i)).join('')}</div><h3>来，第一碗留给你。</h3><p>水车歇下来的时候，老街的灯一盏盏亮了。桂婶把第一笼馄饨推到你面前。你这才发现，长桌的另一头，还留着一把空椅子，椅背上挂着一串野花。</p><p>阿萤说，明年会把灯挂得再远一点。你点点头，伸手接过一只滚烫的碗。</p><div>${pill('首次开席 · ' + clock(f.ending))}${pill('五地团圆')}</div></div>${row(button('制作名单', 'credits', 'secondary'), button('继续逛集市', 'close'))}`,
      );
    } else return false;
    return true;
  }
  function back() {
    if (current === 'memory') {
      open('album');
      return;
    }
    if ((current === 'model' || current === 'confirm') && parent) {
      open(parent);
      return;
    }
    if (origin === 'pause' && current !== 'pause') {
      open('pause');
      return;
    }
    close();
  }
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    back();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) back();
  });
  return {
    open,
    show,
    close,
    back,
    get active() {
      return dialog.open;
    },
    get page() {
      return current;
    },
  };
}
