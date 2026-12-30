// All movement is interpreted in the plane of the current camera. Looking around
// never feeds back into the walking heading or the orbit radius.
import { $ } from './hud.js';
const actions = {
  KeyR: 'home',
  KeyE: 'sell',
  KeyF: 'seek',
  KeyT: 'shop',
  KeyM: 'map',
  KeyG: 'book',
  KeyJ: 'village',
  KeyK: 'kitchen',
  KeyL: 'trails',
  KeyQ: 'power',
  KeyB: 'bag',
  KeyC: 'resetView',
  KeyP: 'observe',
  F1: 'help',
  Escape: 'escape',
  F11: 'fullscreen',
  KeyX: 'stop',
  KeyH: 'fold',
};
const walk = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'];
const cameraKeys = ['KeyI', 'KeyY', 'KeyU', 'KeyO', 'Minus', 'Equal'];
const dead = (v) => (Math.abs(v) > 0.19 ? v : 0);
export function controller({ getRun, getView, panels, playing, action, options }) {
  const held = new Set(),
    touches = new Map(),
    stick = $('stick'),
    field = $('field');
  let joystick = null,
    auto = false,
    mouse = null,
    gamepad = false,
    prior = [],
    repeat = 0,
    blocked = false;
  const moveStick = (x = 0, z = 0) => {
    stick.firstElementChild.style.transform = `translate(${x * 54}%,${z * 54}%)`;
  };
  function stop() {
    auto = false;
    held.delete('Space');
    blocked = true;
  }
  function clear() {
    held.clear();
    touches.clear();
    joystick = null;
    moveStick();
    mouse = null;
    stop();
  }
  function toggle() {
    if (auto) {
      stop();
      getRun().cancel();
    } else if (!getRun().full || getRun().hasRoute) {
      const run = getRun();
      auto = true;
      if (run.full || (run.hasRoute && run.s.fair.tracked && run.orderPacked())) run.home();
      else if (!run.seek(run.s.fair.tracked, true) && !run.hasRoute) stop();
    } else action('seek');
  }
  const inGame = () => playing() && !panels.active && getView()?.mode === 'collect';
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    const code = e.code;
    gamepad = false;
    if (code === 'F11') {
      e.preventDefault();
      if (!e.repeat) action('fullscreen');
      return;
    }
    if (panels.active) {
      if (!e.repeat && !['INPUT', 'SELECT'].includes(e.target.tagName) && actions[code] === panels.page) {
        e.preventDefault();
        panels.close();
      }
      return;
    }
    if (!playing()) {
      if (code === 'Enter' && !e.repeat && e.target.tagName !== 'BUTTON') action('start');
      return;
    }
    if (!inGame() && code === 'KeyF') {
      e.preventDefault();
      if (!e.repeat) action('record');
      return;
    }
    if (!inGame() && code === 'Enter') {
      e.preventDefault();
      if (!e.repeat) action('snap');
      return;
    }
    if (cameraKeys.includes(code)) {
      held.add(code);
      e.preventDefault();
      return;
    }
    if (!inGame() && !['Escape', 'KeyP', 'KeyC'].includes(code)) return;
    if (walk.includes(code)) {
      e.preventDefault();
      auto = false;
      held.add(code);
      return;
    }
    if (code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        if (options.hold) toggle();
        else if (!getRun().returning) {
          held.add('Space');
          const ex = getRun();
          if (ex.active.length) ex.assist();
          if (!ex.active.length && !ex.path.length && !ex.full) ex.seek();
        }
      }
      return;
    }
    if (actions[code]) {
      e.preventDefault();
      if (e.repeat) return;
      if (code === 'KeyF' && e.shiftKey) toggle();
      else action(actions[code]);
    }
  });
  document.addEventListener('keyup', (e) => held.delete(e.code));
  document.addEventListener(
    'pointerdown',
    () => {
      gamepad = false;
    },
    { capture: true },
  );
  field.addEventListener('pointerdown', (e) => {
    if (!inGame()) return;
    mouse = null;
    touches.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      touch: e.pointerType === 'touch',
      cancel: e.button !== 0,
    });
    if (touches.size > 1) touches.forEach((p) => (p.cancel = true));
    if (e.button === 0 && e.pointerType !== 'touch') field.setPointerCapture(e.pointerId);
  });
  field.addEventListener('pointermove', (e) => {
    if (!inGame()) return;
    if (!e.buttons && e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY };
    const p = touches.get(e.pointerId);
    if (!p) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > (p.touch ? 14 : 8)) p.cancel = true;
  });
  field.addEventListener('pointerleave', () => {
    mouse = null;
  });
  window.addEventListener('pointercancel', (e) => touches.delete(e.pointerId));
  window.addEventListener('pointerup', (e) => {
    const p = touches.get(e.pointerId);
    touches.delete(e.pointerId);
    if (!p || p.cancel || !inGame() || e.button !== 0) return;
    const view = getView(),
      ex = getRun(),
      id = view.pick(e.clientX, e.clientY, p.touch);
    stop();
    if (id !== null) ex.start(id);
    else {
      const pos = view.ground(e.clientX, e.clientY);
      if (pos) ex.to(pos);
    }
  });
  function drag(e) {
    if (!joystick || joystick.id !== e.pointerId) return;
    const rect = stick.getBoundingClientRect(),
      x = e.clientX - rect.left - rect.width / 2,
      z = e.clientY - rect.top - rect.height / 2;
    const m = Math.max(rect.width * 0.26, Math.hypot(x, z));
    joystick.x = x / m;
    joystick.z = z / m;
    moveStick(x / m, z / m);
  }
  stick.addEventListener('pointerdown', (e) => {
    joystick = { id: e.pointerId };
    stick.setPointerCapture(e.pointerId);
    auto = false;
    drag(e);
    e.preventDefault();
  });
  stick.addEventListener('pointermove', drag);
  stick.addEventListener('lostpointercapture', () => {
    joystick = null;
    moveStick();
  });
  // Traverse controls in reading order on both narrow and wide layouts.
  function navigate(dir) {
    const root = panels.active ? $('modal') : $('cover');
    const items = [...root.querySelectorAll('button:not(:disabled),input,select')].filter(
      (el) => el.getClientRects().length,
    );
    if (!items.length) return;
    const focused = items.indexOf(document.activeElement);
    const next = focused < 0 ? 0 : (focused + dir + items.length) % items.length;
    items[next].focus({ preventScroll: true });
    items[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function adjust(delta) {
    const el = document.activeElement;
    if (el?.type === 'range') el.value = Number(el.value) + delta * 5;
    else if (el?.tagName === 'SELECT')
      el.selectedIndex = Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + delta));
    else {
      navigate(delta);
      return;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function pad(dt) {
    const p = Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard');
    if (!p) {
      gamepad = false;
      prior = [];
      return {};
    }
    const [mx, mz, rx, ry] = p.axes.map(dead);
    const buttons = p.buttons.map((b) => b.pressed),
      press = (i) => buttons[i] && !prior[i];
    let result = {};
    if (mx || mz || rx || ry || buttons.some(Boolean)) gamepad = true;
    if (!buttons[0]) blocked = false;
    const first = press(0),
      menu = panels.active || !playing();
    if (menu) {
      const nav = buttons[12] || mz < -0.62 ? -1 : buttons[13] || mz > 0.62 ? 1 : 0;
      const slide = buttons[14] || mx < -0.62 ? -1 : buttons[15] || mx > 0.62 ? 1 : 0;
      if (nav || slide) {
        if (repeat <= 0) {
          if (nav) navigate(nav);
          else adjust(slide);
          repeat = 0.22;
        }
        repeat -= dt;
      } else repeat = 0;
      if (first) {
        const f = document.activeElement;
        if (f?.tagName === 'BUTTON' || f?.type === 'checkbox') f.click();
        else if (!panels.active) action('start');
        else navigate(1);
      }
      if (press(1) && panels.active) panels.back();
      if (press(9)) action(panels.active ? 'close' : 'start');
    } else {
      if (rx || ry)
        getView().orbit(
          (-rx * dt * 2.09 * options.sensitivity) / 100,
          (ry * dt * 1.46 * options.sensitivity) / 100,
        );
      if (inGame()) {
        if (mx || mz) auto = false;
        result = { mx, mz, a: buttons[0] && !blocked };
        const bindings = [
          'seek',
          'stop',
          'home',
          'shop',
          'village',
          'map',
          'power',
          'bag',
          'book',
          'pause',
          'resetView',
          'observe',
          'village',
          'auto',
          'bag',
          'map',
        ];
        for (let i = 0; i < bindings.length; i++)
          if (press(i)) {
            action(bindings[i]);
            break;
          }
      } else if (press(1) || press(9)) action('observe');
      else if (first) action('shutter');
    }
    prior = buttons;
    return result;
  }
  function sample(dt) {
    const { mx = 0, mz = 0, a = false } = pad(dt);
    if (!playing() || panels.active) return {};
    const d = (k) => (held.has(k) ? 1 : 0),
      view = getView();
    const yaw = d('KeyU') - d('KeyO'),
      pitch = d('KeyI') - d('KeyY'),
      zoom = d('Minus') - d('Equal');
    if (yaw || pitch || zoom) view.orbit(yaw * 1.6 * dt, pitch * dt, zoom * 8 * dt);
    if (!inGame()) return {};
    const dx = d('KeyD') - d('KeyA') + d('ArrowRight') - d('ArrowLeft') + dead(joystick?.x ?? 0) + mx;
    const dz = d('KeyS') - d('KeyW') + d('ArrowDown') - d('ArrowUp') + dead(joystick?.z ?? 0) + mz;
    const dir = dx || dz ? view.direction(dx, dz) : { x: 0, z: 0 };
    return { ...dir, hold: (held.has('Space') || a) && !getRun().returning, chain: auto };
  }
  return {
    clear,
    stop,
    sample,
    toggle,
    get pad() {
      return gamepad;
    },
    get auto() {
      return auto;
    },
    hover() {
      return mouse && inGame() ? getView().pick(mouse.x, mouse.y) : null;
    },
  };
}
