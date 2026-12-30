import * as T from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { screenplay } from './ceremony.js';
import { followCamera } from './camera-follow.js';
import { createLandscape, CLIMATES } from './landscape.js';
import { createPlants, cropObject, cropGeometry } from './botany.js';
import { playerModel, equippedTool, basket } from './actors.js';
import { helperModel, animateHelper } from './item-models.js';
import { combine, mat, matte, glow } from './craft.js';
import { createHarvestEffects } from './harvest-effects.js';
import { MARKET, surfaceHeight, walkable, findPath, followPath } from './navigation.js';
import { bagCount, capacity, workerTarget, CROPS } from './engine.js';

function daylight(scene) {
  const hemi = new T.HemisphereLight('#fffce8', '#b6d5be', 1.72);
  const sun = new T.DirectionalLight('#fff4d1', 2.1);
  const sky = new T.DirectionalLight('#b5e5ff', 0.45);
  sky.position.set(10, 19, -16);
  const lantern = new T.PointLight('#ffdb91', 0, 4.7, 1.9);
  scene.add(hemi, sun, sun.target, sky, lantern);
  sun.position.set(-16, 23, 8);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 31, bottom: -31, near: 0.1, far: 99 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00024;
  sun.shadow.normalBias = 0.027;
  sun.shadow.mapSize.set(2048, 2048);
  function set(id) {
    const env = CLIMATES[id];
    lantern.intensity = id === 4 ? 3.9 : 0;
    hemi.color.set(id === 4 ? '#b6d4ef' : '#edffff');
    hemi.groundColor.set(id === 4 ? '#587aab' : '#d0d8b5');
    hemi.intensity = [1.53, 1.52, 1.52, 1.71, 1.61][id];
    sun.color.set(env[3]);
    sun.intensity = [2.18, 2.16, 1.88, 2.31, 1.46][id];
    sun.position.set(-18, [23, 23, 19, 16, 20][id], 8);
    sky.intensity = id === 4 ? 0.25 : 0.39;
    scene.background = new T.Color(env[1]);
    scene.fog = new T.Fog(env[2], id === 2 ? 10 : 14, id === 2 ? 49 : id === 4 ? 54 : 70);
  }
  function dusk() {
    lantern.intensity = 0;
    hemi.color.set('#e4d4ff');
    hemi.groundColor.set('#ab7255');
    hemi.intensity = 1.31;
    sun.color.set('#ff9565');
    sun.intensity = 1.34;
    sky.intensity = 0.53;
    scene.background = new T.Color('#ed9768');
    scene.fog = new T.Fog('#bd707c', 12, 58);
  }
  return { set, sun, dusk, lantern };
}
let preview;
const itemCache = new Map();
export function drawItemPreview(canvas, kind, id) {
  const k = [kind, id, canvas.width, canvas.height].join(':');
  if (!itemCache.has(k)) {
    if (!preview) {
      preview = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      preview.outputColorSpace = T.SRGBColorSpace;
      preview.toneMapping = T.NeutralToneMapping;
    }
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(31, canvas.width / canvas.height, 0.01, 80);
    const model =
      kind === 'crop'
        ? cropObject(id)
        : kind === 'helper'
          ? helperModel(id)
          : kind === 'basket'
            ? new T.Group()
            : equippedTool(id);
    if (kind === 'basket') basket(model);
    scene.add(model);
    daylight(scene);
    const box = new T.Box3().setFromObject(model),
      center = box.getCenter(new T.Vector3()),
      size = box.getSize(new T.Vector3());
    const dir = new T.Vector3(0.48, kind === 'crop' ? 0.81 : 0.43, 1).normalize();
    camera.position
      .copy(center)
      .addScaledVector(
        dir,
        Math.max(size.y + size.z * dir.y * 0.65, (size.x + size.z * 0.38) / camera.aspect) * 2.23,
      );
    camera.lookAt(center);
    preview.setSize(canvas.width, canvas.height);
    preview.render(scene, camera);
    const cache = document.createElement('canvas');
    cache.width = canvas.width;
    cache.height = canvas.height;
    cache.getContext('2d').drawImage(preview.domElement, 0, 0);
    itemCache.set(k, cache);
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(itemCache.get(k), 0, 0);
}
function crewActors(scene) {
  const actors = [],
    pool = new Map(),
    group = new T.Group(),
    spot = new T.Vector3();
  scene.add(group);
  let key = '';
  function refresh(state) {
    const next = [state.scene, state.levels.helper, state.levels.sheep, state.levels.drone].join();
    if (key === next) return;
    key = next;
    group.clear();
    actors.length = 0;
    for (const kind of ['helper', 'sheep', 'drone']) {
      for (let i = 0; i < Math.min(2, state.levels[kind]); i++) {
        const slot = kind + i;
        if (!pool.has(slot)) {
          const m = helperModel(kind),
            materials = new Map();
          m.traverse((o) => {
            if (!o.isMesh) return;
            if (!materials.has(o.material)) {
              const single = o.material.clone();
              single.transparent = true;
              materials.set(o.material, single);
            }
            o.material = materials.get(o.material);
          });
          m.scale.setScalar(kind === 'drone' ? 0.69 : kind === 'sheep' ? 0.86 : 0.81);
          pool.set(slot, { mesh: m, materials: [...materials.values()] });
        }
        const { mesh, materials } = pool.get(slot);
        const phase = (({ helper: 0, sheep: 1, drone: 2 }[kind] + i * 3) * Math.PI) / 3 + 0.38;
        const spawn = { x: state.player.x + Math.cos(phase) * 5, z: state.player.z + Math.sin(phase) * 5 };
        const origin = walkable(state.scene, spawn.x, spawn.z) ? spawn : { x: 0.67, z: 10.53 };
        mesh.position.set(origin.x, kind === 'drone' ? 2.71 : 0, origin.z);
        group.add(mesh);
        actors.push({
          kind,
          mesh,
          materials,
          index: i,
          phase,
          path: [],
          id: null,
          yaw: 0,
          alpha: 0,
          next: 0,
        });
      }
    }
  }
  function update(t, dt, s, plants, active, positions, reduced, camera, focus) {
    refresh(s);
    if (!actors.length) return;
    const worker = workerTarget(s, plants, active, positions);
    // Only one visible worker needs to act on the exact target. The others
    // scout neighbouring patches in their own sectors, including when idle.
    const reserved = new Set(active);
    for (const a of actors) {
      const m = a.mesh,
        lead = a === actors[0] && worker;
      if (t >= a.next || (lead && a.id !== worker.id) || (a.id !== null && plants[a.id]?.growth < 1)) {
        const sx = Math.cos(a.phase),
          sz = Math.sin(a.phase);
        let goal = { x: s.player.x + 5.74 * sx, z: s.player.z + 5.74 * sz };
        let best = Infinity,
          chosen = null;
        if (lead) chosen = worker.id;
        else if (worker)
          for (const plant of plants) {
            if (plant.growth < 1 || reserved.has(plant.id)) continue;
            const pos = positions[plant.id],
              d = Math.hypot(goal.x - pos.x, goal.z - pos.z);
            if (d < best) {
              best = d;
              chosen = plant.id;
            }
          }
        if (chosen !== null) {
          const p = positions[chosen];
          goal = { x: p.x + sx * 0.67, z: p.z + sz * 0.67 };
          if (!walkable(s.scene, goal.x, goal.z)) goal = p;
        }
        if (!walkable(s.scene, goal.x, goal.z)) goal = s.player;
        if (a.kind !== 'drone') a.path = findPath(s.scene, m.position, goal);
        a.id = chosen;
        a.goal = { x: goal.x, z: goal.z };
        a.next = t + 1.14 + a.index * 0.41;
      }
      reserved.add(a.id);
      let stepped = false;
      if (a.kind === 'drone') {
        const p = a.goal || s.player;
        m.position.lerp(
          spot.set(p.x, 2.62 + (reduced ? 0 : Math.cos(t * 2 + a.phase) * 0.136), p.z),
          Math.min(1, dt * 1.87),
        );
        m.rotation.y = reduced ? 0 : Math.sin(t * 0.791) * 0.54;
      } else {
        const actor = { scene: s.scene, tool: 0, player: { x: m.position.x, z: m.position.z, yaw: a.yaw } };
        const moved = followPath(actor, a.path, dt * 0.72);
        a.yaw = actor.player.yaw;
        m.position.set(
          actor.player.x,
          surfaceHeight(s.scene, actor.player.x, actor.player.z) +
            (moved ? Math.abs(Math.sin(t * 7)) * 0.062 : 0),
          actor.player.z,
        );
        m.rotation.y = a.yaw;
        m.rotation.x = reduced ? 0 : (moved ? 0.026 : 0.106) * Math.sin(t * 4 + a.phase);
        stepped = moved > 0.001;
      }
      animateHelper(m, stepped, t, reduced);
      // Fade a companion only when it is in front of the player. This is
      // evaluated for the chosen orbit, independent of walking direction.
      spot.copy(m.position);
      if (a.kind !== 'drone') spot.y += a.kind === 'helper' ? 0.86 : 0.47;
      spot.applyMatrix4(camera.matrixWorldInverse);
      const depth = -spot.z;
      const lateral = Math.hypot(spot.x, spot.y * 0.72);
      const desired =
        depth < focus - 0.54
          ? T.MathUtils.smoothstep(lateral / Math.max(depth, 0.01), 0.11, 0.168) *
            T.MathUtils.smoothstep(depth, focus * 0.44, focus * 0.53)
          : 1;
      a.alpha += ((depth <= 0 ? 0 : desired) - a.alpha) * (1 - Math.exp(-18 * dt));
      m.visible = a.alpha > 0.025;
      for (const material of a.materials) material.opacity = a.alpha;
    }
  }
  return {
    update,
    group,
    reset() {
      key = '';
    },
  };
}
// A stippled line-of-sight opening: only the part of a roof or a tree
// actually between the avatar and camera disappears. The camera never drifts.
function cutaway() {
  const focus = { value: 10 },
    cinema = { value: 0 },
    viewport = { value: new T.Vector2(1, 1) };
  const variants = new Map();
  function affect(world) {
    world.root.traverse((m) => {
      if (!m.isMesh || ![mat, matte, glow].includes(m.material)) return;
      if (!variants.has(m.material)) {
        const copy = m.material.clone();
        copy.onBeforeCompile = (shader) => {
          shader.uniforms.playerDepth = focus;
          shader.uniforms.cinema = cinema;
          shader.uniforms.viewport = viewport;
          shader.fragmentShader =
            'uniform float playerDepth,cinema; uniform vec2 viewport;\n' +
            shader.fragmentShader.replace(
              '#include <clipping_planes_fragment>',
              `#include <clipping_planes_fragment>
      vec2 delta=(gl_FragCoord.xy-.5*viewport)/viewport.y;
      float zGap=playerDepth-1./gl_FragCoord.w;
      float gate=1.-1./(gl_FragCoord.w*playerDepth);
      float width=.11+smoothstep(.19,.59,gate)*.35;
      float center=(1.-smoothstep(width,width+.069,length(delta)))*smoothstep(.53,1.23,zGap);
      float floorMask=smoothstep(-.155,-.055,delta.y);
      float k=max(smoothstep(.47,.515,gate),center*floorMask*(1.-cinema));
      if(k>.01&&fract(dot(floor(gl_FragCoord.xy),vec2(.7548777,.56984)))<k*1.01)discard;`,
            );
        };
        variants.set(m.material, copy);
      }
      m.material = variants.get(m.material);
    });
  }
  return {
    affect,
    update(depth, w, h, movie) {
      cinema.value = movie ? 1 : 0;
      focus.value = depth;
      viewport.value.set(w, h);
    },
    variants,
  };
}
export function createGameView(canvas, opts = {}) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    light = daylight(scene),
    player = playerModel(),
    crew = crewActors(scene),
    fade = cutaway();
  scene.add(player.root);
  const camera = new T.PerspectiveCamera(45, 1, 0.085, 200),
    controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.enablePan = false;
  controls.minDistance = 4.68;
  controls.maxDistance = 43;
  controls.maxPolarAngle = Math.PI * 0.471;
  controls.minPolarAngle = Math.PI * 0.081;
  controls.mouseButtons = { LEFT: null, MIDDLE: T.MOUSE.ROTATE, RIGHT: T.MOUSE.ROTATE };
  controls.touches = { ONE: null, TWO: T.TOUCH.DOLLY_ROTATE };
  controls.zoomSpeed = 0.758;
  const ray = new T.Raycaster(),
    point = new T.Vector2(),
    tmp = new T.Vector3(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const harvestFX = createHarvestEffects(scene, player.backpack);
  const worldCache = new Map(),
    toolCache = new Map();
  let movie = null,
    portrait = null;
  let world,
    layer,
    sceneId = -1,
    positions = [],
    W = 1,
    H = 1,
    mode = 'collect',
    equipped = -1,
    currentTool,
    currentPlayer,
    needsReset = true,
    settings = opts,
    cropRef = [];
  const rings = Array.from({ length: 18 }, () => {
    const m = new T.Mesh(
      new T.RingGeometry(0.616, 0.675, 44),
      new T.MeshBasicMaterial({
        color: '#fff8b0',
        transparent: true,
        opacity: 0.96,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return m;
  });
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    W = Math.max(1, bounds.width);
    H = Math.max(1, bounds.height);
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio || 1,
        settings.quality === 'low' ? 0.77 : settings.quality === 'high' ? 1.6 : 1.12,
      ),
    );
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = W / H < 0.85 ? 54 : 45;
    camera.updateProjectionMatrix();
  }
  function configure(next) {
    settings = next;
    controls.rotateSpeed = (settings.sensitivity || 100) * 0.0064;
    const shadows = next.quality !== 'low',
      size = next.quality === 'high' ? 2048 : 1024;
    if (light.sun.shadow.mapSize.x !== size || renderer.shadowMap.enabled !== shadows) {
      light.sun.shadow.map?.dispose();
      light.sun.shadow.map = null;
      light.sun.shadow.mapSize.set(size, size);
      renderer.shadowMap.enabled = shadows;
      renderer.shadowMap.needsUpdate = true;
      scene.traverse((obj) => {
        if (obj.material) obj.material.needsUpdate = true;
      });
    }
    resize();
  }
  function reset() {
    portrait = null;
    player.root.visible = true;
    crew.group.visible = true;
    needsReset = true;
    if (currentPlayer) {
      followCamera(
        camera.position,
        controls.target,
        currentPlayer,
        true,
        W / H < 0.75,
        [-1.22, 3.166, 11.98],
      );
      needsReset = false;
      controls.update();
    }
  }
  function orbit(horizontal, vertical, zoom = 0) {
    const delta = camera.position.clone().sub(controls.target),
      spherical = new T.Spherical().setFromVector3(delta);
    spherical.theta += horizontal;
    spherical.phi = T.MathUtils.clamp(
      spherical.phi + vertical,
      controls.minPolarAngle,
      controls.maxPolarAngle,
    );
    spherical.radius = T.MathUtils.clamp(spherical.radius + zoom, controls.minDistance, controls.maxDistance);
    camera.position.setFromSpherical(spherical).add(controls.target);
    controls.update();
  }
  function disposeWorld(old) {
    old.root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      if (
        o.material &&
        o.material !== mat &&
        o.material !== matte &&
        o.material !== glow &&
        ![...fade.variants.values()].includes(o.material)
      )
        o.material.dispose();
    });
  }
  function load(id, points) {
    if (sceneId === id && points === positions) return;
    harvestFX.clear();
    layer?.dispose();
    world?.root.removeFromParent();
    sceneId = id;
    positions = points;
    cropRef = [];
    crew.reset();
    world = worldCache.get(id);
    if (!world) {
      world = createLandscape(id);
      fade.affect(world);
      if (worldCache.size >= 2) {
        const key = worldCache.keys().next().value,
          old = worldCache.get(key);
        disposeWorld(old);
        worldCache.delete(key);
      }
      worldCache.set(id, world);
    } else {
      worldCache.delete(id);
      worldCache.set(id, world);
    }
    scene.add(world.root);
    layer = createPlants(scene, positions);
    light.set(id);
    needsReset = true;
    currentPlayer = null;
    renderer.shadowMap.needsUpdate = true;
  }
  function worldPoint(x, y, z) {
    tmp.set(x, y, z).project(camera);
    return {
      x: (tmp.x + 1) * W * 0.5,
      y: (1 - tmp.y) * H * 0.5,
      visible: tmp.z >= -1 && tmp.z <= 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.06,
    };
  }
  function frameWildlife() {
    if (!world?.subject || mode !== 'observe') return;
    if (!portrait) portrait = { eye: camera.position.clone(), target: controls.target.clone() };
    player.root.visible = false;
    crew.group.visible = false;
    const aim = world.subject;
    const a = Math.atan2(currentPlayer.x - aim.x, currentPlayer.z - aim.z);
    controls.target.copy(aim);
    const range = W / H < 0.85 ? 6.9 : 5.3;
    camera.position.set(aim.x + Math.sin(a) * range, aim.y + 1.62, aim.z + Math.cos(a) * range);
    controls.update();
    camera.updateMatrixWorld();
  }
  function wildlifeFrame() {
    if (!world?.subject || !currentPlayer || movie) return null;
    const { x, y, z } = world.subject,
      centre = worldPoint(x, y, z);
    const d = Math.hypot(x - currentPlayer.x, z - currentPlayer.z);
    const depth = camera.position.distanceTo(world.subject);
    const central =
      centre.visible && Math.abs(centre.x - W * 0.5) < W * 0.369 && Math.abs(centre.y - H * 0.5) < H * 0.328;
    const size = 0.94 / (2 * depth * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)));
    return {
      x: centre.x,
      y: centre.y,
      distance: d,
      centred: central,
      large: size >= 0.057,
      close: d < 9.85,
      ready: central && size >= 0.057 && d < 9.85,
    };
  }
  function project(id, h = 0.3) {
    const p = positions[id];
    return p ? worldPoint(p.x, h, p.z) : { x: 0, y: 0, visible: false };
  }
  function pick(x, y, touch = false) {
    let id = null,
      best = 1;
    for (const p of positions) {
      const plant = cropRef[p.id];
      if (!plant || plant.growth < 0.03) continue;
      const center = project(p.id, plant.growth * 0.32);
      if (!center.visible) continue;
      const radius = T.MathUtils.clamp(
        ((plant.growth >= 1 ? 0.65 : 0.37) * H) /
          Math.max(2, camera.position.distanceTo(tmp.set(p.x, 0.32, p.z))),
        touch ? 21 : 11,
        touch ? 54 : 48,
      );
      const score = Math.hypot(center.x - x, center.y - y) / radius;
      if (score < best) {
        best = score;
        id = p.id;
      }
    }
    return id;
  }
  function ground(x, y) {
    point.set((x / W) * 2 - 1, (-y / H) * 2 + 1);
    ray.setFromCamera(point, camera);
    return ray.ray.intersectPlane(plane, tmp) ? { x: tmp.x, z: tmp.z } : null;
  }
  function direction(dx, dz) {
    const f = new T.Vector3();
    camera.getWorldDirection(f);
    f.y = 0;
    f.normalize();
    return { x: -f.z * dx - f.x * dz, z: f.x * dx - f.z * dz };
  }
  function sync(s, t, dt, active) {
    if (equipped !== s.tool) {
      currentTool?.removeFromParent();
      if (s.tool && !toolCache.has(s.tool)) toolCache.set(s.tool, equippedTool(s.tool));
      currentTool = toolCache.get(s.tool) ?? null;
      if (currentTool) {
        if (s.tool < 5) {
          currentTool.scale.setScalar(0.81);
          currentTool.position.set(0, -0.598, 0.078);
          currentTool.rotation.set(0.01, s.tool === 4 ? 0.97 : -0.138, -0.086);
          player.grip.add(currentTool);
        } else player.vehicle.add(currentTool);
      }
      equipped = s.tool;
    }
    const fill = bagCount(s) / capacity(s);
    player.backpack.scale.setScalar(0.855 + s.levels.basket * 0.042);
    player.contents.visible = fill > 0;
    player.contents.position.y = 0.391 + 0.236 * fill;
    player.contents.children.forEach((c, i) => (c.visible = i < Math.ceil(fill * 4)));
    currentPlayer = { x: s.player.x, y: surfaceHeight(s.scene, s.player.x, s.player.z), z: s.player.z };
    light.lantern.position.set(currentPlayer.x - 0.56, currentPlayer.y + 1.98, currentPlayer.z + 1.657);
    player.root.position.set(currentPlayer.x, currentPlayer.y, currentPlayer.z);
    player.pose(t, dt, s, active, positions, settings.reduced);
  }
  function theater(value) {
    if (value && !movie) {
      movie = {
        eye: camera.position.clone(),
        target: controls.target.clone(),
        age: 0,
        away: sceneId !== 0,
        world,
      };
      if (movie.away) {
        world.root.removeFromParent();
        world = worldCache.get(0);
        if (!world) {
          world = createLandscape(0);
          fade.affect(world);
          movie.temporary = world;
        }
        scene.add(world.root);
      }
      controls.enabled = false;
      light.dusk();
      harvestFX.clear();
      crew.group.visible = false;
    } else if (!value && movie) {
      if (movie.away) {
        world.update(0, camera, 5, true, null, null);
        world.root.removeFromParent();
        if (movie.temporary) disposeWorld(world);
        world = movie.world;
        scene.add(world.root);
      }
      camera.position.copy(movie.eye);
      controls.target.copy(movie.target);
      movie = null;
      controls.enabled = true;
      controls.update();
      light.set(sceneId);
      crew.group.visible = true;
    }
  }
  function render(t, dt, s, plants, active = [], hover = null, batch = []) {
    if (!layer) return;
    cropRef = plants;
    const actor = movie
      ? { ...s, scene: 0, tool: 0, player: { x: -4.69, z: 17.27, yaw: -0.157, moving: false } }
      : s;
    sync(actor, t, dt, active);
    if (!movie && needsReset) reset();
    else if (!movie && mode === 'collect') followCamera(camera.position, controls.target, currentPlayer);
    let focusDistance;
    if (movie) {
      movie.age += dt;
      focusDistance = screenplay(camera, movie.age, settings.reduced);
    } else {
      controls.update();
      focusDistance = camera.position.distanceTo(controls.target);
    }
    camera.updateMatrixWorld();
    layer.update(movie?.away ? [] : plants, t, active, settings.reduced, camera);
    fade.update(focusDistance, canvas.width, canvas.height, movie || portrait);
    const ids = active.length ? active : batch.length ? batch : hover === null ? [] : [hover];
    rings.forEach((ring, i) => {
      const id = ids[i];
      ring.visible = id !== undefined;
      if (ring.visible) {
        const pos = positions[id];
        ring.position.set(pos.x, 0.052, pos.z);
        ring.material.opacity = i ? 0.56 : 0.94;
        ring.material.color.set(plants[id]?.growth === 1 ? '#fff390' : '#e8fff3');
      }
    });
    world.update(t, camera, Math.floor(s.fair.step / 2), settings.reduced, s.fair, movie?.age ?? null);
    if (!movie) crew.update(t, dt, s, plants, active, positions, settings.reduced, camera, focusDistance);
    harvestFX.update(dt);
    renderer.render(scene, camera);
  }
  function setMode(value) {
    if (value === 'collect' && portrait) {
      camera.position.copy(portrait.eye);
      controls.target.copy(portrait.target);
      controls.update();
      portrait = null;
      player.root.visible = true;
      crew.group.visible = true;
    }
    mode = value;
    controls.mouseButtons.LEFT = value === 'observe' ? T.MOUSE.ROTATE : null;
    controls.touches.ONE = value === 'observe' ? T.TOUCH.ROTATE : null;
    canvas.style.cursor = value === 'observe' ? 'grab' : 'default';
  }
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 1) e.preventDefault();
  });
  canvas.addEventListener('auxclick', (e) => {
    if (e.button === 1) e.preventDefault();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  function harvest(type, id, quality) {
    const p = positions[id];
    if (p && !settings.reduced)
      harvestFX.emit(type, { x: p.x, y: surfaceHeight(sceneId, p.x, p.z), z: p.z }, quality);
  }
  configure(opts);
  return {
    theater,
    wildlifeFrame,
    frameWildlife,
    load,
    resize,
    configure,
    pick,
    ground,
    direction,
    worldPoint,
    project,
    render,
    reset,
    setMode,
    orbit,
    harvest,
    get framing() {
      return !!portrait;
    },
    get feedbackCount() {
      return harvestFX.count;
    },
    get metrics() {
      return { ...renderer.info.render, ...renderer.info.memory };
    },
    get cameraState() {
      return { eye: camera.position.toArray(), target: controls.target.toArray() };
    },
    get mode() {
      return mode;
    },
    get positions() {
      return positions;
    },
  };
}
