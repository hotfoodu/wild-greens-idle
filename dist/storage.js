import { freshState, restore } from './engine.js';
export const SAVE_KEY = 'wild-greens-v1';
const stringKey = (slot, debug) =>
  debug ? 'wild-greens-debug-v1' : SAVE_KEY + (slot === 0 ? '' : '-slot' + slot);
const MAX = 1024 * 1024;
function checkValue(v, depth = 0) {
  if (depth > 10) throw Error('存档层级异常');
  if (typeof v === 'number' && (!Number.isFinite(v) || Math.abs(v) > Number.MAX_SAFE_INTEGER))
    throw Error('存档数值异常');
  if (!v || typeof v !== 'object') return;
  for (const [k, child] of Object.entries(v)) {
    if (['__proto__', 'constructor', 'prototype'].includes(k) || k.length > 72) throw Error('存档字段异常');
    checkValue(child, depth + 1);
  }
}
export function decode(raw, debug = false) {
  if (!raw || typeof raw !== 'string' || raw.length > MAX || new TextEncoder().encode(raw).length > MAX)
    throw Error('存档为空或过大');
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw Error('文件不是有效的 JSON 存档');
  }
  if (data?.title === 'wild-greens-idle' && data.format === 1) data = data.save;
  if (Array.isArray(data?.fields) || Array.isArray(data?.levels)) throw Error('存档结构不正确');
  if (
    !data ||
    ![1, 2, 3, 4].includes(data.version) ||
    !Number.isFinite(data.coins) ||
    data.coins < 0 ||
    !data.levels ||
    typeof data.levels !== 'object'
  )
    throw Error('无法识别这份存档或版本过新');
  if (!!data.debug !== debug) throw Error('测试存档与正式存档不能互相导入');
  checkValue(data);
  if (data.version >= 3) {
    const owns = (list, n) =>
      Array.isArray(list) &&
      list.length <= n &&
      list.includes(0) &&
      list.every((i) => Number.isInteger(i) && i >= 0 && i < n) &&
      new Set(list).size === list.length;
    if (
      !owns(data.ownedScenes, 5) ||
      !owns(data.ownedTools, 7) ||
      !data.ownedScenes.includes(data.scene) ||
      !data.ownedTools.includes(data.tool)
    )
      throw Error('地图或工具记录异常');
    if (data.version >= 4) {
      if (
        !Number.isSafeInteger(data.season) ||
        data.season < 1 ||
        !Number.isFinite(data.savedAt) ||
        data.savedAt < 0 ||
        data.savedAt > 8640000000000000
      )
        throw Error('存档时间异常');
      if (
        !data.fair ||
        !Number.isInteger(data.fair.step) ||
        data.fair.step < 0 ||
        data.fair.step > 10 ||
        !Array.isArray(data.fair.pantry) ||
        data.fair.pantry.length !== 5 ||
        data.fair.pantry.some(
          (row) =>
            !Array.isArray(row) ||
            row.length !== 12 ||
            row.some((n) => !Number.isInteger(n) || n < 0 || n > 9999),
        )
      )
        throw Error('集市进度异常');
      if (
        !Array.isArray(data.bag) ||
        data.bag.some((item) => !item || !data.ownedScenes.includes(item.origin))
      )
        throw Error('缺少物品产地');
    }
    if (
      !Array.isArray(data.bag) ||
      !Array.isArray(data.ownedScenes) ||
      !Array.isArray(data.ownedTools) ||
      !data.fields ||
      typeof data.fields !== 'object'
    )
      throw Error('缺少田野或背篓数据');
    if (
      data.bag.some(
        (i) =>
          !i ||
          !Number.isInteger(i.type) ||
          i.type < 0 ||
          i.type >= 12 ||
          ![0, 1, 2].includes(i.quality) ||
          !Number.isSafeInteger(i.qty) ||
          i.qty <= 0 ||
          !Number.isSafeInteger(i.unitValue) ||
          i.unitValue <= 0 ||
          i.unitValue > 1e10,
      )
    )
      throw Error('背篓物品数据损坏');
    if (
      Object.entries(data.fields).some(
        ([id, field]) =>
          !/^[0-4]$/.test(id) ||
          !Array.isArray(field) ||
          field.length > 128 ||
          field.some(
            (p) =>
              !p ||
              !Number.isInteger(p.type) ||
              p.type < 0 ||
              p.type > 11 ||
              !Number.isFinite(p.growth) ||
              p.growth < 0 ||
              p.growth > 1 ||
              (p.work != null && (!Number.isFinite(p.work) || p.work < 0 || p.work > 1)),
          ),
      )
    )
      throw Error('田野记录不完整');
  }
  const s = restore(JSON.stringify(data));
  s.debug = debug;
  if (data.version >= 3 && s.bag.reduce((n, i) => n + i.qty, 0) !== data.bag.reduce((n, i) => n + i.qty, 0))
    throw Error('背篓容量与物品数不符');
  return s;
}
export function encode(s) {
  return JSON.stringify({ title: 'wild-greens-idle', format: 1, save: s });
}
export function saves(storage, debug = false) {
  const statusKey = debug ? 'greens-debug-current' : 'greens-current';
  const read = (k) => {
    try {
      return storage.getItem(k);
    } catch {
      return k.startsWith(SAVE_KEY) ? '!read-error' : null;
    }
  };
  let active = debug ? 0 : Number(read(statusKey)) || 0;
  if (![0, 1, 2].includes(active)) active = 0;
  let warning = '',
    prevBackup = Date.now();
  function slotKey(i = active) {
    if (![0, 1, 2].includes(i)) throw Error('无效存档位');
    return stringKey(i, debug);
  }
  const safe = (raw) => {
    if (!raw) return null;
    try {
      return decode(raw, debug);
    } catch {
      return null;
    }
  };
  function info(i = active) {
    const key = slotKey(i),
      raw = read(key),
      backup = read(key + '.bak'),
      s = safe(raw),
      b = safe(backup);
    return {
      slot: i,
      current: s,
      backup: b,
      damaged: ((raw !== null || backup !== null) && !s && !b) || (raw !== null && !s),
      empty: raw === null && backup === null,
    };
  }
  function get(i = active) {
    const item = info(i);
    if (item.damaged && !item.backup) throw Error('存档损坏，已保留原文件。可切换存档或导入备份。');
    if (!item.current && item.backup) warning = '上次存档异常，已从自动备份恢复';
    const s = item.current ?? item.backup ?? freshState();
    s.debug = debug;
    return s;
  }
  function select(i) {
    warning = '';
    const s = get(i);
    active = i;
    prevBackup = Date.now();
    try {
      storage.setItem(statusKey, String(i));
    } catch {
      warning = '此设备未允许写入存档。';
    }
    return s;
  }
  function write(s, forceBackup = false) {
    const key = slotKey(),
      now = Math.max(Date.now(), Number(s.savedAt) || 0),
      old = read(key);
    try {
      if (!!s.debug !== debug) throw Error('存档类型不匹配');
      if (old === '!read-error') throw Error('未能读取原存档。请先导出进度，并检查读写权限。');
      if (old !== null && !safe(old) && !forceBackup && !safe(read(key + '.bak')))
        throw Error('旧存档异常，已停止写入。请使用其他存档位。');
      const next = JSON.stringify({ ...s, savedAt: now });
      decode(next, debug);
      if ((forceBackup || now - prevBackup >= 90000 || read(key + '.bak') === null) && safe(old)) {
        storage.setItem(key + '.bak', old);
        prevBackup = now;
      }
      if (forceBackup) prevBackup = now;
      storage.setItem(key, next);
      s.savedAt = now;
      warning = '';
      return true;
    } catch (e) {
      warning =
        e.name === 'QuotaExceededError' ? '存储空间已满，请导出进度' : e.message || '写入失败，请导出进度';
      return false;
    }
  }
  function replace(raw) {
    const s = decode(raw, debug);
    if (!write(s, true)) throw Error(warning);
    return s;
  }
  function back() {
    const s = info().backup;
    if (!s) throw Error('暂时没有备份');
    return replace(encode(s));
  }
  return {
    info,
    get,
    select,
    write,
    replace,
    back,
    get warning() {
      return warning;
    },
    get slot() {
      return active;
    },
  };
}
export function readSettings(storage) {
  const defaults = {
    music: 45,
    effects: 75,
    ambience: 35,
    muted: false,
    reduced: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    quality: 'normal',
    sensitivity: 100,
    contrast: false,
    hold: false,
    fps: 60,
    scale: 100,
    autoPause: true,
  };
  let opts = {};
  try {
    opts = JSON.parse(storage.getItem('greens-options') || '{}') || {};
  } catch {}
  for (const k of ['reduced', 'muted', 'contrast', 'hold', 'autoPause'])
    if (typeof opts[k] === 'boolean') defaults[k] = opts[k];
  for (const k of ['music', 'effects', 'ambience'])
    if (Number.isFinite(opts[k])) defaults[k] = Math.min(100, Math.max(0, opts[k]));
  if (['low', 'normal', 'high'].includes(opts.quality)) defaults.quality = opts.quality;
  if ([30, 60, 120].includes(opts.fps)) defaults.fps = opts.fps;
  if ([90, 100, 110, 120].includes(opts.scale)) defaults.scale = opts.scale;
  if (Number.isFinite(opts.sensitivity)) defaults.sensitivity = Math.min(180, Math.max(30, opts.sensitivity));
  return defaults;
}
