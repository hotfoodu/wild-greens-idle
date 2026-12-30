import { CROPS, QUALITIES, bagCount } from './engine.js';
import { orderStatus } from './festival.js';
import { MARKET } from './navigation.js';
import { $ } from './hud.js';

export function feedback(view, canvas, options) {
  const ctx = canvas.getContext('2d'),
    market = $('market');
  let W = 0,
    H = 0,
    dpr = 1,
    floats = [],
    pulse = 0;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function reward(cut) {
    if (!cut.manual) return;
    const prev = floats.at(-1);
    if (prev && prev.age < 0.23 && prev.type === cut.type) {
      prev.qty++;
      prev.quality = Math.max(prev.quality, cut.quality);
      return;
    }
    const p = view.positions[cut.id];
    if (!p) return;
    floats.push({ ...cut, x: p.x, z: p.z, age: 0, qty: 1 });
    if (floats.length > 6) floats.shift();
  }
  function label(txt, x, y, size, color = '#fff7ca', outline = '#234c3a') {
    ctx.font = `bold ${size}px "Microsoft YaHei",sans-serif`;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.fillStyle = color;
    ctx.strokeText(txt, x, y);
    ctx.fillText(txt, x, y);
  }
  function pathDots(ex, t) {
    let a = ex.s.player,
      dist = 0,
      start = options.reduced ? 0 : (t * 2.2) % 1;
    for (const b of ex.path) {
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d < 0.01) continue;
      while (start <= dist + d) {
        const u = (start - dist) / d,
          p = view.worldPoint(a.x + (b.x - a.x) * u, 0.085, a.z + (b.z - a.z) * u);
        if (p.visible) {
          ctx.fillStyle = '#fff6afa8';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.9, 0, Math.PI * 2);
          ctx.fill();
        }
        start += 0.736;
      }
      dist += d;
      a = b;
    }
  }
  function focus(p, t, color = '#fff6a2') {
    const y = p.y - (options.reduced ? 0 : Math.cos(t * 4) * 3);
    ctx.beginPath();
    ctx.moveTo(p.x - 7, y - 6);
    ctx.lineTo(p.x, y);
    ctx.lineTo(p.x + 7, y - 6);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#244628c7';
    ctx.stroke();
    ctx.lineWidth = 3.9;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function draw(ex, t, dt, hover, hidden = false) {
    ctx.clearRect(0, 0, W, H);
    if (hidden) {
      market.hidden = true;
      return;
    }
    const s = ex.s,
      mp = view.worldPoint(MARKET.x, 3.4, MARKET.z - 1.845);
    market.hidden =
      !mp.visible ||
      mp.y < 85 ||
      mp.y > H - 125 ||
      mp.x < 76 ||
      mp.x > W - 75 ||
      (mp.x < 275 && mp.y < 320) ||
      Math.hypot(mp.x - W / 2, mp.y - H / 2) < 63;
    if (!market.hidden) {
      market.style.left = Math.round(mp.x - market.offsetWidth / 2) + 'px';
      market.style.top = Math.round(mp.y - market.offsetHeight) + 'px';
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (ex.path.length) pathDots(ex, t);
    const q = s.fair.tracked ? orderStatus(s) : null;
    const wanted = q?.scene === s.scene ? q.items.filter((i) => i.missing).map((i) => i.type) : [];
    const tutorial = !s.guide.hidden && s.guide.step < 2;
    const best = tutorial ? ex.nearest() : wanted.length ? ex.nearest({ wanted }) : null;
    for (const p of ex.field) {
      const active = ex.active.includes(p.id),
        over = hover === p.id;
      const guide = p.id === best && !ex.path.length && !ex.active.length && !ex.full;
      const star = p.growth >= 1 && p.quality > 0;
      if (!active && !over && !p.work && !guide && !star) continue;
      const pos = view.project(p.id, 0.866 + 0.218 * p.quality);
      if (!pos.visible) continue;
      const behind =
        Math.abs(pos.x - W * 0.5) < Math.min(H * 0.065, 96) && pos.y > H * 0.34 && pos.y < H * 0.604;
      if (star && !behind)
        label(
          QUALITIES[p.quality].star,
          pos.x,
          pos.y,
          17,
          p.quality === 2 ? '#ffdc63' : '#f0fdff',
          p.quality === 2 ? '#995015' : '#436968',
        );
      if (guide)
        focus(
          { x: behind ? pos.x + (pos.x >= W * 0.5 ? 1 : -1) * H * 0.073 : pos.x, y: pos.y - (star ? 20 : 4) },
          t,
          tutorial ? '#fff79e' : '#f1ffb8',
        );
      if (active || (p.work > 0 && !behind) || (over && p.growth < 1)) {
        const foot = view.project(p.id, 0.08),
          bar = active ? 46 : 30,
          x = foot.x - bar * 0.5,
          y = foot.y + 8;
        ctx.beginPath();
        ctx.roundRect(x - 1.5, y - 1.5, bar + 3, 9, 5);
        ctx.fillStyle = '#143f35ce';
        ctx.fill();
        ctx.fillStyle = active ? '#ffda66' : p.growth < 1 ? '#badc86' : '#92dab1';
        ctx.beginPath();
        ctx.roundRect(x, y, bar * (p.growth < 1 ? p.growth : p.work), 6, 3);
        ctx.fill();
      }
    }
    if (pulse > 0 && !options.reduced) {
      const p = s.player,
        mid = view.worldPoint(p.x, 0.02, p.z);
      ctx.lineWidth = 3.5;
      ctx.globalAlpha = pulse * 0.7;
      ctx.strokeStyle = '#fff19b';
      ctx.beginPath();
      ctx.ellipse(mid.x, mid.y, 235 * (1 - pulse), 102 * (1 - pulse), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      pulse = Math.max(0, pulse - dt * 1.2);
    }
    for (const a of floats) {
      a.age += dt;
      const pos = view.worldPoint(a.x, 1.126, a.z);
      if (!pos.visible) continue;
      const y = pos.y - (a.special ? 37 : 0) - (options.reduced ? 0 : 24 * a.age);
      ctx.globalAlpha = Math.max(0, Math.min(1, (1.32 - a.age) * 2.72));
      if (a.special) label('巧劲！', pos.x, y, 18, '#ffea72', '#85461c');
      else
        label(
          '+' + a.qty + ' ' + CROPS[a.type].name + QUALITIES[a.quality].star,
          pos.x,
          y,
          15,
          a.quality === 2 ? '#ffdd65' : '#fff8db',
        );
    }
    floats = floats.filter((a) => a.age < 1.32);
    ctx.globalAlpha = 1;
  }
  function spark(id) {
    const p = view.positions[id];
    floats.push({ x: p.x, z: p.z, special: true, age: 0 });
  }
  resize();
  return {
    spark,
    reward,
    resize,
    draw,
    clear() {
      floats = [];
      pulse = 0;
    },
    flash() {
      pulse = 1;
    },
  };
}
