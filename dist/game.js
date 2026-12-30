import {
  freshState,
  buy,
  buyTool,
  bagCount,
  offline,
  prestige,
  SCENES,
  TOOLS,
  CROPS,
  UPGRADES,
  capacity,
  price,
} from './engine.js';
import { WILDLIFE, remember } from './wildlife.js';
import { SUBTITLES } from './ceremony.js';
import { TRAILS, collectGift, wearGift } from './trails.js';
import { Expedition } from './expedition.js';
import {
  orderStatus,
  dishStatus,
  progressFor,
  claimOrder,
  cook,
  RECIPES,
  openFestival,
  VILLAGERS,
  BADGES,
  SCARVES,
} from './festival.js';
import { advanceGuide, journeyGoal } from './progression.js';
import { saves, readSettings, decode, encode } from './storage.js';
import { createGameView } from './game-3d.js';
import { feedback } from './feedback.js';
import { controller } from './controller.js';
import { soundscape } from './soundscape.js';
import { createHUD, $, fmt, art, portrait, toast, titleCard, clock } from './hud.js';
import { createPanels, button, row } from './panels.js';

const desktop = window.greensDesktop;
const storage = desktop || {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
};
const store = saves(storage),
  options = readSettings(storage),
  hud = createHUD(),
  audio = soundscape(options);
let film = null;
let ex = new Expedition(freshState()),
  view,
  fx,
  inputs,
  playing = false,
  frameTime = 0,
  t = 0,
  lastSave = 0,
  lastHUD = 0,
  lastPause = 0;
let suspended = false,
  hover = null,
  stagedImport = null,
  photoTimer = 0,
  starting = false,
  lost = false,
  paused = false,
  saveNotice = '',
  running = false;
const gallery = SCENES.map((s, i) => './media/scene-' + i + '.webp');
const panels = createPanels({
  getRun: () => ex,
  store,
  options,
  images: gallery,
  resetInputs: () => inputs?.clear(),
  onPause(value) {
    paused = value;
    audio.menu(value);
    frameTime = 0;
    hover = null;
    if (value && playing) {
      lastPause = performance.now();
      save();
    }
    if (!value) {
      stagedImport = null;
      if (playing && view?.mode === 'collect') $('field').focus({ preventScroll: true });
    }
  },
});
const field = $('field');
function fail(message) {
  if (panels.active) panels.close();
  $('errorText').textContent = message;
  $('bootError').hidden = false;
  playing = false;
  audio.suspend(true);
}
function save(force = false) {
  if (!playing) return true;
  lastSave = performance.now();
  const ok = store.write(ex.s, force);
  if (!ok && saveNotice !== store.warning) {
    saveNotice = store.warning;
    toast(store.warning);
  }
  if (ok) saveNotice = '';
  return ok;
}
function title() {
  const info = store.info(),
    s = info.current || info.backup;
  $('start').disabled = false;
  $('start').textContent = info.damaged && !s ? '选择存档' : s ? '继续游戏' : '开始游戏';
  $('continueInfo').textContent = s
    ? '存档 ' + (store.slot + 1) + ' · 第 ' + s.season + ' 春 · ' + SCENES[s.scene].name
    : info.damaged
      ? '当前存档读取异常，原记录已保留。'
      : '';
  $('cover').hidden = false;
  $('hud').hidden = true;
  $('photo').hidden = true;
  document.querySelector('.desktop').hidden = !desktop;
  $('start').focus({ preventScroll: true });
}
function resize() {
  view?.resize();
  fx?.resize();
}
function settings(persist = false) {
  document.documentElement.style.setProperty('--scale', options.scale / 100);
  for (const k of ['reduced', 'contrast']) document.body.classList.toggle(k, options[k]);
  audio.config();
  if (persist)
    try {
      storage.setItem('greens-options', JSON.stringify(options));
    } catch {
      toast('无法保存偏好设置');
    }
}
function render(dt = 0) {
  if (!view || !playing || lost) return;
  const observing = view.mode === 'observe' || film !== null;
  const timing = ex.timing;
  if (timing) $('beat').style.setProperty('--cursor', timing.work * 100 + '%');
  const batch =
    hover === null || observing || ex.full
      ? []
      : ex.batchFor(hover).slice(0, capacity(ex.s) - bagCount(ex.s));
  view.render(t, dt, ex.s, ex.field, observing ? [] : ex.active, observing ? null : hover, batch);
  fx.draw(ex, t, dt, hover, observing);
  if (view.mode === 'observe') showSubject();
}
function switchField() {
  hover = null;
  inputs.clear();
  fx.clear();
  view.load(ex.s.scene, ex.positions);
  audio.change(ex.s.scene);
  hud.update(ex, options, null, inputs.pad, false);
  frameTime = 0;
  render();
}
function emit(name, d) {
  const s = ex.s;
  if (name === 'tip') toast(d.text);
  else if (name === 'watch') frameSubject();
  else if (name === 'idle') inputs.stop();
  else if (name === 'trail') {
    inputs.clear();
    audio.chime();
    save();
    panels.open('letter', d.id);
  } else if (name === 'cut') {
    fx?.reward(d);
    view?.harvest(d.type, d.id, d.quality);
    if (d.manual) audio.dig(s.tool, true, d.quality);
    if (d.first && s.found.length > 1) toast('手记收录了新野菜 · ' + CROPS[d.type].name);
  } else if (name === 'dig') audio.dig(d.tool);
  else if (name === 'finesse') {
    audio.dig(1, true, 1);
    fx?.spark(d.id);
  } else if (name === 'sale') {
    const q = orderStatus(s);
    if (!ex.hasRoute || (s.fair.tracked && q?.ready)) inputs.stop();
    audio.chime('sale');
    toast('售出 ' + d.qty + ' 株　+' + fmt(d.value) + ' 金币' + (q?.ready ? '　·　委托可交付' : ''));
    if (d.newcomers.length) toast(d.newcomers.map((i) => CROPS[i].name).join('、') + '长出新芽了');
    save();
  } else if (name === 'full') {
    if (!ex.hasRoute || !inputs.auto) inputs.stop();
    if (!ex.returning) toast(inputs.auto ? '背篓满啦，自动回集市售卖' : '背篓满啦，按 R 返程售卖');
  } else if (name === 'power') {
    fx?.flash();
    audio.chime('upgrade');
    toast(d.v.skill + '　' + (d.count > 1 ? '惠及 ' + d.count + ' 株' : d.v.effect));
    save();
  } else if (name === 'badge') {
    toast('收获纪念章 · ' + BADGES[d.id][0]);
  } else if (name === 'scene') {
    switchField();
    titleCard(SCENES[d.id].name);
    save();
  }
  lastHUD = 0;
}
function start(s, fromFile = true) {
  if (!view) {
    view = createGameView(field, options);
    fx = feedback(view, $('fx'), options);
  }
  const away = (Date.now() - s.savedAt) / 1000;
  const gathered = fromFile ? offline(s) : 0;
  ex = new Expedition(s, emit);
  t = 0;
  playing = true;
  view.setMode('collect');
  paused = false;
  panels.close();
  hud.expand();
  $('notice').replaceChildren();
  $('sceneName').textContent = '';
  $('cover').hidden = true;
  $('photo').hidden = true;
  $('hud').hidden = false;
  field.focus({ preventScroll: true });
  switchField();
  if (store.warning) toast(store.warning);
  if (away >= 30 && gathered) toast('欢迎回来，帮手已收好 ' + gathered + ' 株野菜。');
  else if (away >= 30 && s.cut) toast('欢迎回来，田野又长出新芽了。');
  save();
}
async function begin(slot = store.slot) {
  if (starting || lost) return;
  if (playing && !save()) {
    toast('保存失败，请先导出进度');
    return;
  }
  starting = true;
  if (!playing) {
    $('start').disabled = true;
    $('start').textContent = '沿着山路出发…';
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  // Keep saving the old slot until the new expedition is ready to replace it.
  let state;
  try {
    state = store.select(slot);
  } catch (e) {
    starting = false;
    if (!playing) title();
    panels.open('slots');
    toast(e.message);
    return;
  }
  try {
    start(state);
  } catch (e) {
    console.error(e);
    fail('打开三维场景时遇到了问题。请确认显卡驱动支持 WebGL 2，然后重试。' + e.message);
  } finally {
    starting = false;
  }
}
function backToTitle() {
  if (!save()) {
    toast('请先导出进度，再返回标题。');
    return;
  }
  playing = false;
  inputs.clear();
  panels.close();
  fx.clear();
  $('sceneName').textContent = '';
  $('notice').replaceChildren();
  audio.change(0);
  title();
}
function confirmBox(title, copy, yes, label = '确认', no = 'back', icon = 0, danger = false) {
  panels.show(
    'confirm',
    `<div class="hero-note">${art(icon)}<p>${copy}</p></div>` +
      row(button('取消', no, 'secondary'), button(label, yes, danger ? 'danger' : 'primary')),
    [title, '请确认'],
    true,
  );
}
function replaceWith(s) {
  const next = store.replace(encode(s));
  start(next, false);
}
function showReward(q) {
  const s = ex.s,
    v = VILLAGERS[q.scene],
    id = q.index,
    build = id < 10 && id % 2 === 1;
  const next =
    id === 3
      ? '溪畔茶座开张 · 解锁自动往返和蜜橘黄领巾'
      : id >= 10
        ? '这桌也坐满了，街坊们又捎来了新的口信。'
        : build
          ? '已建成' + v.stall + ' · 获得' + SCARVES[q.scene + 1] + '领巾'
          : '学会了' + RECIPES[q.scene].name + '，获赠一份试吃' + (id === 0 ? ' · 解锁山野之力 Q' : '');
  panels.show(
    'receipt',
    `<div class="hero-note">${portrait(q.scene)}<h3>${v.name}</h3><p>${q.done}</p><div class="reward"><b>＋${fmt(q.coins)} 金币</b></div><p>${next}</p></div>` +
      row(
        button(build ? '看看老街' : '打开厨房', build ? 'street' : 'kitchen', 'secondary'),
        button(id === 9 ? '赴春宴' : '下一封信', 'village'),
      ),
    [q.title, '委托完成'],
    true,
  );
}
function makeDish(i, force = false) {
  const s = ex.s,
    q = orderStatus(s),
    dish = RECIPES[i];
  if (!dish) return;
  const concerns = [];
  if (s.fair.meal) concerns.push('会替换正在享用的' + RECIPES[s.fair.meal.id].name + '。');
  if (dishStatus(s, i).reserved) concerns.push('会动用「' + q.title + '」的食材，需要重新采集。');
  if (concerns.length && !force) {
    confirmBox(
      '做一份' + dish.name,
      concerns.join('') + '<br>' + dish.effect + '。',
      'cookNow:' + i,
      '仍然制作',
      'kitchen',
      8 + i,
    );
    return;
  }
  if (cook(s, i, force)) {
    audio.chime();
    panels.close();
    toast(dish.name + ' · ' + dish.effect);
    save();
  } else {
    panels.open('kitchen');
    toast('这道菜还没备齐材料');
  }
}
function fetchIngredient(i) {
  const s = ex.s,
    missing = progressFor(s, i, RECIPES[i].need).filter((k) => k.missing);
  if (!s.ownedScenes.includes(i)) return panels.open('map', i);
  panels.close();
  inputs.stop();
  if (ex.full || !missing.length) return ex.home();
  if (s.scene !== i) ex.travel(i);
  const id = ex.nearest({ wanted: missing.map((k) => k.type) });
  if (id !== null) ex.start(id);
  else toast('还没有成熟的' + missing.map((k) => CROPS[k.type].name).join('、') + '，先收一批别的吧。');
}
async function fullscreen() {
  try {
    if (desktop) await desktop.fullscreen();
    else if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast('当前窗口不支持切换全屏');
  }
}
function premiere() {
  if (film || !ex.s.fair.ending) return false;
  panels.close();
  inputs.clear();
  ex.cancel();
  hover = null;
  fx.clear();
  $('sceneName').textContent = '';
  $('notice').replaceChildren();
  $('hud').hidden = true;
  $('cinema').hidden = false;
  document.querySelector('#cinema button').focus();
  film = { age: 0, caption: -1 };
  view.theater(true);
  audio.change(4);
  updateFilm(0);
  return true;
}
function updateFilm(dt) {
  film.age += dt;
  const i = SUBTITLES.findLastIndex(([from]) => film.age >= from);
  if (i !== film.caption) {
    film.caption = i;
    const [_, who, line] = SUBTITLES[i];
    $('cinema').querySelector('strong').textContent = who;
    $('cinema').querySelector('p').textContent = line;
  }
  if (film.age >= 17.4) finish();
}
function finish() {
  if (!film) return;
  film = null;
  view.theater(false);
  $('cinema').hidden = true;
  $('hud').hidden = false;
  audio.change(ex.s.scene);
  render();
  panels.open('ending');
}
function photoHint() {
  if (view?.mode !== 'observe') return;
  $('photo').classList.remove('dim');
  clearTimeout(photoTimer);
  if (!options.reduced && !view.framing) photoTimer = setTimeout(() => $('photo').classList.add('dim'), 4100);
}
function photo() {
  if (!view) return;
  const on = view.mode !== 'observe';
  panels.close();
  inputs.clear();
  hover = null;
  view.setMode(on ? 'observe' : 'collect');
  $('hud').hidden = on;
  $('photo').hidden = !on;
  $('notice').replaceChildren();
  $('sceneName').textContent = '';
  if (on) {
    photoHint();
    toast('拖动旋转，滚轮缩放 · 回车保存原图 · P 返回');
    save();
  }
  frameTime = 0;
  render();
}
function showSubject() {
  const a = view.wildlifeFrame(),
    name = WILDLIFE[ex.s.scene].name;
  const el = $('finder'),
    btn = $('remember'),
    again = ex.s.fair.album[ex.s.scene];
  btn.disabled = !a?.ready;
  const focus = $('focusAnimal');
  focus.hidden = !a?.close && !view.framing;
  const txt = view.framing ? '人物入镜' : '对焦动物';
  if (focus.textContent !== txt) focus.textContent = txt;
  const caption = again ? '重拍相片' : '拍进手记';
  if (btn.textContent !== caption) btn.textContent = caption;
  const line = a?.ready
    ? '已入镜 · ' + name
    : !a?.close
      ? '靠近' + name + ' · ' + Math.ceil(a?.distance ?? 0) + ' 米'
      : !a.centred
        ? '转动镜头，寻找' + name
        : '拉近镜头，拍清' + name;
  if (el.textContent !== line) el.textContent = line;
  el.classList.toggle('lock', !!a?.ready);
}
function watch(id) {
  const q = WILDLIFE[id],
    s = ex.s;
  if (!q || !s.ownedScenes.includes(id)) return panels.open('map', id);
  panels.close();
  inputs.clear();
  if (s.scene !== id) ex.travel(id);
  const [x, z] = q.watch;
  if (ex.to({ x, z })) {
    ex.watching = true;
    toast('出发寻找' + q.name + ' · 抵达后自动取景');
  }
}
function frameSubject() {
  if (view.mode !== 'observe') photo();
  view.frameWildlife();
  render();
  showSubject();
  photoHint();
}
function record() {
  if (view?.mode !== 'observe' || !view.wildlifeFrame()?.ready) return;
  render();
  const thumb = document.createElement('canvas'),
    ctx = thumb.getContext('2d');
  thumb.width = 352;
  thumb.height = 198;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const ratio = Math.min(field.width / 352, field.height / 198),
    w = 352 * ratio,
    h = 198 * ratio;
  const a = view.wildlifeFrame(),
    b = field.getBoundingClientRect(),
    ox = (a.x * field.width) / b.width,
    oy = (a.y * field.height) / b.height;
  const sx = Math.min(field.width - w, Math.max(0, ox - w / 2)),
    sy = Math.min(field.height - h, Math.max(0, oy - h / 2));
  ctx.drawImage(field, sx, sy, w, h, 0, 0, 352, 198);
  if (!remember(ex.s, thumb.toDataURL('image/webp', 0.83))) return toast('相片保存失败，可试试保存原图。');
  ex.checkAwards();
  const ok = save();
  audio.chime();
  photo();
  panels.open('album');
  if (ok) toast(WILDLIFE[ex.s.scene].name + '已收进手记。');
}
function download(blob, name) {
  const href = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 60000);
}
async function snap() {
  if (view?.mode !== 'observe') return;
  render();
  const blob = await new Promise((resolve) => field.toBlob(resolve, 'image/png'));
  if (!blob) return toast('保存画面失败');
  if (desktop) {
    if (await desktop.picture(new Uint8Array(await blob.arrayBuffer()))) toast('画面已保存');
  } else download(blob, '春山-' + SCENES[ex.s.scene].short + '-' + Date.now() + '.png');
}
async function exportSave() {
  const data = playing ? ex.s : store.get();
  if (playing) save();
  const raw = encode(data);
  if (desktop) {
    if (await desktop.export(raw)) toast('已导出存档 ' + (store.slot + 1));
  } else
    download(
      new Blob([raw], { type: 'application/json' }),
      '春山-存档' + (store.slot + 1) + '-' + Date.now() + '.json',
    );
}
function importPreview(raw) {
  const s = decode(raw);
  stagedImport = raw;
  confirmBox(
    '导入存档',
    '第 ' +
      s.season +
      ' 春　·　' +
      SCENES[s.scene].name +
      '<br>' +
      fmt(s.coins) +
      ' 金币　·　已玩 ' +
      clock(s.playSeconds) +
      '<br>将替换存档 ' +
      (store.slot + 1) +
      '，保留当前进度的备份。',
    'confirmImport',
    '导入并继续',
    'slots',
    13,
  );
}
async function importSave() {
  if (desktop) {
    const raw = await desktop.import();
    if (raw) importPreview(raw);
  } else $('file').click();
}
$('file').addEventListener('change', async () => {
  const f = $('file').files[0];
  $('file').value = '';
  if (!f) return;
  try {
    if (f.size > 1024 * 1024) throw Error('文件过大');
    importPreview(await f.text());
  } catch (e) {
    toast(e.message);
  }
});
async function perform(code) {
  const [key, raw, extra] = code.split(':'),
    arg = raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : raw,
    id = extra !== undefined && /^\d+$/.test(extra) ? Number(extra) : extra;
  const s = ex.s,
    f = s.fair;
  if (starting || (film && key !== 'finish' && key !== 'fullscreen')) return;
  switch (key) {
    case 'retry':
      location.reload();
      break;
    case 'start':
      return begin();
    case 'slot':
      return begin(arg);
    case 'close':
      panels.close();
      break;
    case 'back':
      panels.back();
      break;
    case 'sound':
      options.muted = !options.muted;
      settings(true);
      audio.unlock();
      break;
    case 'fullscreen':
      return fullscreen();
    case 'title':
      backToTitle();
      break;
    case 'quit':
      if (!save()) return toast('保存失败，请先导出存档。');
      return desktop?.quit();
    case 'escape':
      if (view.mode === 'observe') photo();
      else if (inputs.auto || ex.returning || ex.exploring || ex.watching) {
        inputs.stop();
        ex.cancel();
      } else panels.open('pause');
      break;
    case 'auto':
      inputs.toggle();
      break;
    case 'stop':
      inputs.stop();
      ex.cancel();
      break;
    case 'observe':
      photo();
      break;
    case 'snap':
      return snap();
    case 'record':
      return record();
    case 'focusAnimal':
      if (view.framing) {
        view.reset();
        render();
      } else if (view.wildlifeFrame()?.close) frameSubject();
      break;
    case 'watch':
      return watch(arg);
    case 'shutter':
      return view?.wildlifeFrame()?.ready ? record() : snap();
    case 'resetView':
      view.reset();
      break;
    case 'fold':
      hud.fold();
      break;
    case 'skip':
      s.guide.hidden = true;
      save();
      break;
    case 'review':
      s.guide = { step: 0, hidden: false };
      hud.expand();
      panels.close();
      save();
      break;
    case 'home':
      panels.close();
      inputs.stop();
      if (ex.returning) ex.cancel();
      else if (ex.near && !bagCount(s)) panels.open('village');
      else ex.home();
      break;
    case 'sell':
      inputs.stop();
      ex.sell();
      break;
    case 'market':
      if (ex.near && !bagCount(s)) panels.open('village');
      else {
        inputs.stop();
        ex.home();
      }
      break;
    case 'seek':
    case 'seekOrder':
      if (key === 'seek' && ex.active.length) {
        ex.assist();
        break;
      }
      panels.close();
      inputs.stop();
      ex.seek(key === 'seekOrder');
      break;
    case 'power':
      ex.power();
      break;
    case 'explore':
      if (!s.ownedScenes.includes(arg)) return panels.open('map', arg);
      panels.close();
      inputs.clear();
      if (s.scene !== arg) ex.travel(arg);
      if (!ex.explore() && s.fair.trails.records[arg].open) panels.open('letter', arg);
      break;
    case 'gift':
      if (collectGift(s, arg)) {
        ex.checkAwards();
        save();
        audio.chime();
        panels.open('letter', arg);
        toast('已佩戴' + TRAILS[arg].gift);
      }
      break;
    case 'wear':
      if (wearGift(s, Number(arg))) {
        audio.chime();
        panels.open('trails');
        save();
      }
      break;
    case 'firstShop':
      panels.open(s.coins >= TOOLS[1].cost ? 'shop' : 'land');
      break;
    case 'journey': {
      const j = journeyGoal(s);
      if (j)
        panels.open(
          j.kind === 'scene'
            ? 'map'
            : j.kind === 'tool'
              ? 'shop'
              : ['soil', 'basket'].includes(j.kind)
                ? 'land'
                : 'crew',
          j.id,
        );
      else panels.open('stats');
      break;
    }
    case 'travel':
    case 'visit':
    case 'goOrder': {
      const destination = key === 'goOrder' ? orderStatus(s)?.scene : key === 'visit' ? 0 : arg;
      if (!SCENES[destination]) return;
      if (
        s.scene !== destination &&
        !s.ownedScenes.includes(destination) &&
        s.coins < SCENES[destination].cost
      )
        return panels.open('map', destination);
      panels.close();
      inputs.clear();
      if (s.scene !== destination) ex.travel(destination);
      if (key === 'visit' && !ex.near) ex.home();
      else if (key === 'goOrder' && !ex.full) ex.seek(true);
      break;
    }
    case 'equip':
    case 'upgrade': {
      const page = panels.page,
        tool = key === 'equip',
        owned = tool && s.ownedTools.includes(arg);
      if (!(tool ? buyTool(s, arg) : buy(s, arg))) return toast('暂时无法购买，请检查金币和前置条件');
      if (tool) ex.cancel();
      advanceGuide(s, 'upgrade');
      audio.chime();
      ex.checkAwards();
      save();
      panels.open(page);
      toast(
        tool
          ? (owned ? '换上了' : '买到了') + TOOLS[arg].name
          : arg === 'basket'
            ? '背篓能装下 ' + capacity(s) + ' 株了'
            : UPGRADES[arg].name + ' 升到 ' + s.levels[arg] + ' 级',
      );
      break;
    }
    case 'track':
      f.tracked = !f.tracked;
      panels.open('village');
      save();
      break;
    case 'claim': {
      const q = claimOrder(s, arg);
      if (!q) {
        panels.open('village');
        return;
      }
      audio.chime();
      ex.checkAwards();
      save();
      showReward(q);
      break;
    }
    case 'cook':
    case 'cookNow':
      makeDish(arg, key === 'cookNow');
      break;
    case 'ingredient':
      fetchIngredient(arg);
      break;
    case 'forage':
      panels.close();
      inputs.clear();
      ex.forage(arg);
      break;
    case 'scarf':
      if (arg <= Math.floor(f.step / 2) && SCARVES[arg]) {
        f.scarf = arg;
        panels.open('street');
        save();
      }
      break;
    case 'finish':
      finish();
      break;
    case 'ending':
      premiere();
      break;
    case 'fest':
      if (openFestival(s, ex.near)) {
        ex.cancel();
        audio.chime();
        ex.checkAwards();
        save();
        premiere();
      }
      break;
    case 'prestige': {
      const next = prestige(s);
      if (next && save()) {
        replaceWith(next);
        titleCard('第 ' + next.season + ' 春');
      }
      break;
    }
    case 'import':
      return importSave();
    case 'confirmImport':
      if (stagedImport) {
        const state = store.replace(stagedImport);
        start(state, false);
        toast('存档导入成功');
      }
      break;
    case 'export':
      return exportSave();
    case 'restore':
      confirmBox(
        '恢复前一份进度',
        '将把存档 ' + (store.slot + 1) + ' 与上一次备份交换。',
        'confirmRestore',
        '恢复备份',
        'slots',
        3,
      );
      break;
    case 'confirmRestore':
      start(store.back(), false);
      toast('已恢复自动备份');
      break;
    case 'reset':
      confirmBox(
        '重新开始',
        '这会覆盖存档 ' + (store.slot + 1) + '。建议先导出进度，原进度将暂存为自动备份。',
        'confirmReset',
        '重新开始',
        'slots',
        0,
        true,
      );
      break;
    case 'confirmReset':
      replaceWith(freshState());
      break;
    case 'slots':
      if (playing && !panels.active) save();
      panels.open('slots');
      break;
    default:
      panels.open(key, arg, id);
      break;
  }
  lastHUD = 0;
}
function act(code) {
  if (!code) return;
  audio.unlock();
  perform(code).catch((e) => {
    console.error(e);
    toast(e.message || '暂时无法完成这项操作。');
  });
}
document.addEventListener(
  'keydown',
  (e) => {
    if (film) {
      e.stopImmediatePropagation();
      e.preventDefault();
      if (!e.repeat && ['Escape', 'Space', 'Enter'].includes(e.code)) finish();
    }
  },
  { capture: true },
);
inputs = controller({
  getRun: () => ex,
  getView: () => view,
  panels,
  playing: () => playing,
  action: act,
  options,
});
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-do]');
  if (button && !button.disabled) act(button.dataset.do);
});
document.addEventListener('input', (e) => {
  const el = e.target,
    k = el.dataset.key;
  if (!Object.hasOwn(options, k)) return;
  options[k] =
    el.type === 'checkbox' ? el.checked : typeof options[k] === 'number' ? Number(el.value) : el.value;
  if (el.type === 'range') el.nextElementSibling.textContent = options[k] + '%';
  settings(true);
  if (['quality', 'sensitivity'].includes(k)) {
    view?.configure(options);
    render();
  }
});
document.addEventListener('pointermove', photoHint);
document.addEventListener(
  'keydown',
  (e) => {
    if (!e.repeat) audio.unlock();
  },
  { once: true },
);
document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('resize', () => {
  resize();
  render();
});
window.addEventListener('beforeunload', (e) => {
  if (!save()) {
    e.preventDefault();
    e.returnValue = '';
  }
});
window.addEventListener('pagehide', () => {
  audio.suspend(true);
});
window.addEventListener('pageshow', () => {
  audio.suspend(false);
  frameTime = 0;
});
window.addEventListener('blur', () => {
  inputs.clear();
  if (!playing) return;
  if (options.autoPause && !paused && view.mode === 'collect' && !film) panels.open('pause');
  else save();
});
document.addEventListener('visibilitychange', () => {
  suspended = document.hidden;
  audio.suspend(suspended);
  frameTime = 0;
  if (suspended) {
    inputs.clear();
    save();
  } else if (playing && !paused && view.mode === 'collect' && !film) {
    const count = offline(ex.s);
    if (count) toast('帮手收好了 ' + count + ' 株菜。');
    save();
  }
});
field.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  lost = true;
  save();
  fail('图形设备连接中断。游戏已尝试保存，重新载入后可以继续。');
});
function frame(now) {
  requestAnimationFrame(frame);
  if (suspended || lost || starting) return;
  const target = !playing ? 30 : paused ? 30 : options.fps;
  const elapsed = now - frameTime;
  if (elapsed < 1000 / target - 0.86) return;
  const dt = frameTime ? Math.min(0.24, elapsed * 0.001) : 0;
  frameTime = now;
  if (film) {
    t += dt;
    updateFilm(dt);
    if (film) render(dt);
    return;
  }
  const controls = inputs.sample(dt);
  if (!playing || paused || starting) return;
  const observe = view.mode === 'observe';
  if (!observe) {
    for (let left = dt; left > 0 && !paused && view.mode === 'collect'; left -= 0.05)
      ex.advance(Math.min(0.05, left), controls);
    if (paused || view.mode !== 'collect') return;
    if (now - lastSave > 5000) save();
    if (!lastHUD || now - lastHUD >= 80) {
      hover = inputs.hover();
      field.style.cursor = hover !== null ? 'pointer' : 'default';
      ex.checkAwards();
      hud.update(ex, options, hover, inputs.pad, inputs.auto);
      lastHUD = now;
    }
  }
  t += dt;
  render(dt);
}
settings();
title();
requestAnimationFrame(frame);
export const game = {
  get run() {
    return ex;
  },
  get view() {
    return view;
  },
  get t() {
    return t;
  },
  get festival() {
    return film?.age ?? null;
  },
  get playing() {
    return playing;
  },
  get paused() {
    return paused;
  },
  get settings() {
    return options;
  },
  get page() {
    return panels.active ? panels.page : null;
  },
};
