import { createHarvestAudio } from './harvest-audio.js';
export function soundscape(settings) {
  const fx = createHarvestAudio(),
    loops = ['trail', 'lantern', 'woods'].map((id, i) => {
      const audio = new Audio();
      audio.preload = 'none';
      audio.src = new URL('./media/' + id + '.ogg', import.meta.url);
      audio.loop = i === 2;
      audio.volume = 0;
      return audio;
    });
  let open = false,
    place = 0,
    dim = false,
    tabbed = false,
    chosen = 0,
    waiting = 0,
    previous = -1;
  for (const a of loops.slice(0, 2))
    a.onended = () => {
      if (a !== loops[chosen]) return;
      waiting = performance.now() + 13500;
      chosen = 1 - chosen;
    };
  function update() {
    const active = open && !settings.muted && !tabbed;
    fx.setLevel(active ? settings.effects / 100 : 0);
    const sceneVolume = dim ? 0.41 : 1;
    loops.forEach((a, i) => {
      const selected = i === 2 ? place !== 4 : chosen === i && performance.now() > waiting;
      const target =
        active && selected ? sceneVolume * (i === 2 ? settings.ambience * 0.005 : settings.music * 0.006) : 0;
      a.volume =
        active && Math.abs(a.volume - target) > 0.018
          ? a.volume + Math.sign(target - a.volume) * 0.018
          : target;
      if (a.volume <= 0) {
        if (!a.paused) a.pause();
        return;
      }
      if (a.paused && !a.dataset.failed) {
        a.play().catch((e) => {
          if (e.name !== 'AbortError') a.dataset.failed = '1';
        });
      }
    });
  }
  const timer = setInterval(update, 90);
  return {
    unlock() {
      if (!open) {
        open = true;
        for (const a of loops) delete a.dataset.failed;
      }
      if (!settings.muted) fx.unlock();
      update();
    },
    config() {
      for (const a of loops) delete a.dataset.failed;
      update();
    },
    change(scene) {
      place = scene;
      if (previous !== scene) {
        chosen = scene === 2 || scene === 4 ? 1 : 0;
        waiting = 0;
        previous = scene;
      }
      update();
    },
    menu(value) {
      dim = value;
      update();
    },
    suspend(value) {
      tabbed = value;
      update();
    },
    dig(tool, end = false, q = 0) {
      if (open && !settings.muted && settings.effects) fx.dig(tool, end, q);
    },
    chime(type) {
      if (open && !settings.muted && settings.effects) fx.chime(type);
    },
    dispose() {
      clearInterval(timer);
      loops.forEach((a) => a.pause());
    },
  };
}
