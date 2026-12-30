import * as T from 'three';
import { Maker, groupAt, blob, tuft, pebble, cylinder, TAU, mat, glow, daisy, combine } from './craft.js';
import { pendant } from './windchimes.js';
export { equippedTool } from './item-models.js';

const hair = '#663820',
  shade = '#462e24',
  skin = '#ffc08c',
  skin2 = '#f2996d',
  boot = '#9a4c28',
  shirt = '#fff3d6',
  seam = '#efcc92',
  cloth = '#25786b',
  trim = '#14574f',
  light = '#459783',
  braid = '#ffcb63',
  straw = '#e4a444';
export const SCARF_COLORS = ['#ea4722', '#1c969f', '#f5a20d', '#61ae43', '#f0788e', '#647fdb'];

function hat(root, style = 0) {
  const b = new Maker();
  b.post('#c88331', 0, 0.005, 0, 0.615, 0.045, 1.03, 32);
  b.post('#f4bb55', 0, 0.055, 0, 0.635, 0.075, 0.76, 32);
  b.post('#f7be5e', 0, 0.115, 0, 0.49, 0.065, 0.76, 32);
  b.post(straw, 0, 0.201, 0, 0.384, 0.235, 0.83, 28);
  b.ball('#f1b24b', 0, 0.29, 0, 0.33, 0.078, 0.33);
  b.ring(braid, 0, 0.02, 0, 0.624, 0.017, Math.PI / 2, 0, 0, 32);
  for (let i = 0; i < 5; i++)
    b.ring(
      i % 2 ? '#fcd57e' : '#dfa046',
      0,
      0.023 + i * 0.019,
      0,
      0.59 - i * 0.036,
      0.009,
      Math.PI / 2,
      0,
      0,
      30,
    );
  for (let i = 0; i < 3; i++)
    b.ring(['#f8c26f', '#daa04f', '#f6c36d'][i], 0, 0.248 + i * 0.034, 0, 0.336 - i * 0.012, 0.009);
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    b.rod(
      i % 2 ? '#ffdc82' : '#db9136',
      [Math.sin(a) * 0.6, 0.044, Math.cos(a) * 0.6],
      [Math.sin(a + 0.032) * 0.39, 0.144, Math.cos(a + 0.032) * 0.39],
      0.008,
    );
  }
  b.post('#12755c', 0, 0.187, 0, 0.382, 0.092, 0.947, 28);
  b.ring('#48a76a', 0, 0.225, 0, 0.354, 0.009);
  b.ball('#158160', -0.365, 0.218, -0.07, 0.16, 0.063, 0.077, 0, -0.5);
  b.ball('#16825a', -0.335, 0.184, -0.2, 0.185, 0.056, 0.078, -0.52, 0.22);
  for (const [x, y, z, r] of [
    [-0.35, 0.217, 0.129, 0.093],
    [-0.28, 0.24, 0.235, 0.081],
    [-0.375, 0.163, 0.013, 0.07],
  ])
    daisy(b, x, y, z, r);
  const m = b.mesh(root);
  m.position.y = 0.238;
  m.rotation.set(0.025, -0.42, 0.045);
  return m;
}
export function basket(root) {
  const b = new Maker();
  b.post('#835025', 0, 0.078, 0, 0.283, 0.08, 1.1, 14);
  b.post('#bd7830', 0, 0.35, 0, 0.294, 0.58, 1.28, 14);
  for (let i = 0; i < 9; i++) {
    const y = 0.096 + i * 0.065,
      r = 0.311 + 0.0092 * i;
    b.ring(i % 2 ? '#d9984b' : '#efb661', 0, y, 0, r, 0.028, Math.PI / 2, 0, 0, 16);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14,
      x = Math.sin(a),
      z = Math.cos(a);
    b.rod(
      i % 2 ? '#985121' : '#ce873a',
      [x * 0.315, 0.07, z * 0.315],
      [x * 0.397, 0.637, z * 0.397],
      0.022,
      1.2,
    );
  }
  b.ring('#efb960', 0, 0.639, 0, 0.392, 0.043);
  b.ring('#88471e', 0, 0.568, 0, 0.399, 0.017);
  b.post('#61411f', 0, 0.629, 0, 0.371, 0.01);
  b.mesh(root);
}
export function playerModel() {
  const root = new T.Group(),
    body = groupAt(root, 0, 0.72, 0),
    legs = [],
    arms = [],
    boots = [],
    forearms = [];
  const shadow = blob(root, 0, 0, 1.91, 1.37, 0.52);
  const b = new Maker();
  b.ball(cloth, 0, 0.034, 0, 0.332, 0.21, 0.268);
  b.post(shirt, 0, 0.323, 0, 0.317, 0.49, 0.86, 17);
  b.ball(shirt, 0, 0.55, 0, 0.315, 0.122, 0.23);
  b.soft(cloth, 0, 0.273, 0.226, 0.434, 0.36, 0.136);
  b.soft('#37917a', 0, 0.212, 0.299, 0.246, 0.131, 0.035, 0, 0.026);
  b.box('#91b479', 0, 0.267, 0.316, 0.24, 0.013, 0.015);
  b.post(trim, 0, 0.105, 0, 0.326, 0.061, 0.99, 16);
  for (const side of [-1, 1]) {
    b.rod(cloth, [side * 0.18, 0.36, 0.245], [side * 0.193, 0.61, 0.14], 0.055);
    b.rod('#9a5d30', [side * 0.22, 0.596, 0.125], [side * 0.278, 0.47, -0.272], 0.037);
    b.rod('#ce8243', [side * 0.276, 0.47, -0.272], [side * 0.285, 0.109, -0.27], 0.029);
    b.ball('#ffcc6b', side * 0.164, 0.396, 0.298, 0.036, 0.035, 0.016);
    b.ball('#804724', side * 0.164, 0.397, 0.313, 0.011);
  }
  b.post(skin, 0, 0.615, 0, 0.15, 0.192);
  b.mesh(body);
  const scarf = new Maker();
  scarf.ring('#ffffff', 0, 0.596, 0, 0.213, 0.065);
  scarf.ball('#eeb893', 0.008, 0.529, 0.262, 0.069, 0.052, 0.045);
  for (const side of [-1, 1])
    scarf.ball('#ffffff', 0.079 * side, 0.463, 0.294, 0.053, 0.127, 0.041, 0, side * 0.58);
  const kerchief = scarf.mesh(body, mat.clone());
  const head = groupAt(body, 0, 1.002, 0.025);
  const face = new Maker();
  face.ball(skin, 0, -0.021, 0.022, 0.431, 0.393, 0.413);
  face.ball(shade, 0, 0.086, -0.088, 0.452, 0.433, 0.425);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    face.ball(
      i % 3 ? hair : shade,
      Math.sin(a) * 0.362,
      Math.cos(a) > 0.55 ? 0.225 : -0.064,
      Math.cos(a) * 0.364 - 0.043,
      0.135,
      0.208,
      0.125,
      a,
      0.18 * Math.sin(a),
    );
  }
  for (let i = -2; i <= 2; i++)
    face.ball(
      i % 2 ? hair : '#7e4529',
      i * 0.122,
      0.193 + 0.019 * i,
      0.362 - 0.022 * i * i,
      0.114,
      0.166,
      0.065,
      0,
      0.35 + i * 0.09,
    );
  for (const sign of [-1, 1]) {
    face.ball(skin2, sign * 0.415, -0.072, 0.006, 0.076, 0.099, 0.065);
    face.ball('#f38f69', sign * 0.245, -0.142, 0.353, 0.072, 0.035, 0.019, sign * 0.57);
    for (const dx of [-0.02, 0.02]) face.ball('#f7b38a', sign * 0.23 + dx, -0.137, 0.368, 0.009);
    face.ball(shade, sign * 0.161, 0.087, 0.409, 0.063, 0.013, 0.014, 0, -0.14 * sign);
  }
  face.ball('#ec9158', 0, -0.085, 0.433, 0.038, 0.021, 0.015);
  for (let i = -3; i < 3; i++)
    face.rod(
      '#8c4532',
      [i * 0.02, -0.195 + i * i * 0.0025, 0.39],
      [(i + 1) * 0.02, -0.195 + (i + 1) ** 2 * 0.0025, 0.39],
      0.01,
    );
  face.mesh(head);
  const eye = new Maker();
  for (const side of [-1, 1]) {
    eye.ball('#34271f', side * 0.159, 0, 0.414, 0.033, 0.061, 0.024, side * 0.33);
    eye.ball('#fff5db', side * 0.156 + 0.008, 0.024, 0.436, 0.011);
  }
  const eyes = eye.mesh(head);
  eyes.position.y = -0.036;
  const hatMesh = hat(head);
  for (const side of [-1, 1]) {
    const leg = groupAt(root, side * 0.162, 0.734, 0);
    legs.push(leg);
    const l = new Maker();
    l.post(cloth, 0, -0.197, 0, 0.146, 0.42, 0.94);
    l.ball(cloth, 0, -0.35, 0.007, 0.143, 0.132, 0.145);
    l.mesh(leg);
    const shin = groupAt(leg, 0, -0.34, 0);
    boots.push(shin);
    const foot = new Maker();
    foot.post(light, 0, -0.09, 0, 0.146, 0.105, 1.09);
    foot.post(boot, 0, -0.195, 0, 0.132, 0.171, 1.07);
    foot.ball(boot, 0, -0.265, 0.062, 0.154, 0.111, 0.223);
    foot.ball('#633720', 0, -0.332, 0.061, 0.157, 0.048, 0.227);
    for (let j = 0; j < 2; j++)
      foot.rod(
        '#ebb872',
        [-0.076, -0.196 + j * 0.041, 0.194 - j * 0.04],
        [0.075, -0.194 + j * 0.041, 0.194 - j * 0.04],
        0.01,
      );
    foot.mesh(shin);
    const arm = groupAt(body, side * 0.326, 0.501, 0);
    arms.push(arm);
    const sleeve = new Maker();
    sleeve.ball(shirt, 0, -0.106, 0, 0.132, 0.214, 0.145);
    sleeve.post(seam, 0, -0.258, 0, 0.129, 0.067, 1.05);
    sleeve.post(shirt, 0, -0.238, 0, 0.144, 0.05, 0.95);
    sleeve.mesh(arm);
    const fore = groupAt(arm, 0, -0.268, 0);
    forearms.push(fore);
    const hand = new Maker();
    hand.post(skin, 0, -0.126, 0, 0.084, 0.294, 1.15);
    hand.ball(skin, 0, -0.281, 0, 0.102, 0.119, 0.095);
    for (let k = -1.5; k < 2; k++)
      hand.ball(skin, k * 0.041, -0.35, 0.036, 0.027, 0.071 - Math.abs(k) * 0.009, 0.032);
    hand.ball(skin, -side * 0.076, -0.285, 0.062, 0.041, 0.072, 0.047, 0, side * 0.34);
    hand.mesh(fore);
  }
  const pack = groupAt(body, 0, 0.005, -0.442);
  basket(pack);
  const contents = groupAt(pack, 0, 0.42, 0);
  for (let i = 0; i < 4; i++) {
    const leaves = new Maker(),
      a = i * 2.4;
    for (let j = 0; j < 4; j++) {
      const ang = a + j * 0.7;
      leaves.add(
        tuft,
        ['#72aa38', '#a4cc42', '#367951', '#569f3f'][j],
        Math.cos(ang) * 0.147,
        0.158,
        Math.sin(ang) * 0.147,
        0.087,
        0.247,
        0.097,
        0.58 * Math.sin(ang),
        0,
        -0.57 * Math.cos(ang),
      );
    }
    if (i % 2 === 0) daisy(leaves, 0.102, 0.338, 0.12, 0.077, '#ffe364', '#dc8222');
    const mesh = leaves.mesh(contents);
    mesh.position.set(Math.sin(a) * 0.139, i * 0.036, Math.cos(a) * 0.139);
  }
  const grip = groupAt(forearms[1], 0, -0.276, 0.003),
    vehicle = groupAt(root, 0, 0, 1.31);
  const charms = Array.from({ length: 5 }, (_, id) => {
    const b = new Maker();
    pendant(b, id, 0, 0, 0, 1.29);
    const m = b.mesh(pack, glow, false);
    m.position.set(0.029, 0.362, -0.412);
    return m;
  });
  let scarfId = -1;
  function pose(t, dt, s, active, positions, reduced) {
    charms.forEach((m, i) => {
      m.visible = s.fair.trails.selected === i;
      m.rotation.z = reduced ? 0 : Math.sin(t * 4) * 0.156;
    });
    if (scarfId !== s.fair.scarf) {
      scarfId = s.fair.scarf;
      kerchief.material.color.set(SCARF_COLORS[scarfId]);
    }
    const tool = s.tool,
      dig = active.length > 0,
      target = dig ? positions[active[0]] : null,
      walking = s.player.moving;
    const aim = target && !walking ? Math.atan2(target.x - s.player.x, target.z - s.player.z) : s.player.yaw;
    root.rotation.y +=
      Math.atan2(Math.sin(aim - root.rotation.y), Math.cos(aim - root.rotation.y)) *
      (reduced ? 1 : 1 - Math.exp(-dt * 17));
    const step = walking ? Math.sin(t * 10) : 0,
      beat = dig ? 0.5 - 0.5 * Math.cos(t * 8) : 0,
      pull = dig && !tool,
      sweep = dig && [3, 4].includes(tool),
      chop = dig && [1, 2].includes(tool),
      mechanical = tool >= 5;
    const crouch = pull ? 0.68 + 0.18 * beat : chop ? 0.29 + 0.14 * beat : sweep ? 0.18 : 0;
    const bounce = walking ? Math.abs(step) * 0.058 : Math.sin(t * 2.5) * 0.014;
    const ride = tool === 6;
    body.position.y = 0.726 - crouch * 0.36 + (reduced ? 0 : bounce) + (ride ? 0.14 : 0);
    body.position.z = crouch * 0.165;
    body.rotation.x = crouch * 0.91 + (walking ? 0.075 : 0);
    body.rotation.y = sweep ? (beat - 0.5) * 1.75 : step * 0.076;
    head.rotation.x = crouch * -0.42 + (dig ? 0.19 : 0);
    head.rotation.z = reduced ? 0 : Math.sin(t * 2.3) * 0.033;
    eyes.scale.y = t % 4.8 > 4.67 && !reduced ? 0.07 : 1;
    hatMesh.rotation.z = 0.044 + step * 0.035;
    pack.rotation.x = -0.165 - step * 0.051;
    shadow.visible = true;
    shadow.scale.set(ride ? 3.5 : 1.91, 1, ride ? 3.46 : 1.37);
    if (mechanical) {
      const rig = vehicle.children[0];
      if (rig)
        for (const joint of rig.children) {
          if (joint.name === 'wheel' && walking) joint.rotation.x += dt * (ride ? 12 : 20);
          if (joint.name === 'reel' && !reduced && (dig || walking)) joint.rotation.x -= dt * (dig ? 9 : 2.5);
        }
    }
    for (let i = 0; i < 2; i++) {
      const dir = i ? 1 : -1;
      legs[i].position.y = 0.734 - crouch * 0.36 + (ride ? 0.14 : 0);
      legs[i].rotation.x = ride ? -1.36 : -crouch * 1.12 + step * dir * 0.59;
      boots[i].rotation.x = ride ? 1.39 : crouch * 2.2 + Math.max(0, -dir * step) * 0.75;
      arms[i].rotation.x = mechanical
        ? -0.98
        : pull
          ? -0.39 - beat * 0.25
          : chop && i
            ? -0.15 - (1 - beat) * 1.35
            : sweep
              ? -0.72
              : -dir * step * 0.39;
      arms[i].rotation.z = mechanical
        ? dir * 0.07
        : sweep
          ? dir * 0.1 + (beat - 0.5) * 0.81
          : pull
            ? -dir * 0.21
            : dir * 0.108;
      forearms[i].rotation.x = mechanical
        ? -0.37
        : pull
          ? -0.31 - beat * 0.2
          : chop && i
            ? -0.29 - (1 - beat) * 0.49
            : -0.24;
    }
    vehicle.visible = mechanical;
    vehicle.position.z = ride ? 0 : 1.46;
    vehicle.rotation.z = dig && mechanical && !reduced ? Math.sin(t * 37) * 0.009 : 0;
  }
  return { root, body, grip, vehicle, backpack: pack, contents, pose };
}
export function vendor(parent, id) {
  const g = groupAt(parent, 0, 0, 0);
  const clothes = ['#c56438', '#5483a7', '#2e715b', '#db8a23', '#465a92'][id],
    color = id === 0 ? '#827361' : id === 3 ? '#c1af8d' : shade;
  const b = new Maker();
  for (const d of [-1, 1]) {
    b.ball('#60402d', d * 0.142, 0.086, 0.04, 0.127, 0.094, 0.183);
    b.post('#463a35', d * 0.142, 0.22, 0, 0.096, 0.246);
  }
  b.post(clothes, 0, 0.704, 0, 0.337, 0.837, 0.84, 14);
  b.ball(clothes, 0, 1.08, 0.01, 0.329, 0.131, 0.235);
  b.post('#fff2ca', 0, 0.803, 0, 0.317, 0.071, 0.988, 17);
  b.post('#eed5a5', 0, 1.156, 0, 0.184, 0.061, 0.75, 16);
  for (let j = 0; j < 3; j++) b.ball('#ffc75e', 0.043, 1.071 - j * 0.09, 0.305, 0.023);
  b.soft(id === 0 ? '#fbe2a5' : id === 2 ? '#94b754' : '#48736c', 0.006, 0.563, 0.277, 0.442, 0.432, 0.075);
  b.rod('#963e21', [-0.054, 1.303, 0.351], [0.003, 1.287, 0.358], 0.009);
  b.rod('#963e21', [0.054, 1.303, 0.351], [0.003, 1.287, 0.358], 0.009);
  b.ball(skin, 0, 1.404, 0.052, 0.335, 0.337, 0.313);
  b.ball(color, 0, 1.55, -0.013, 0.363, 0.311, 0.337);
  for (let i = -2; i <= 2; i++)
    b.ball(color, i * 0.115, 1.616 + i * 0.018, 0.248 - 0.012 * i * i, 0.11, 0.112, 0.087);
  for (const side of [-1, 1]) {
    b.ball('#32251c', 0.121 * side, 1.407, 0.352, 0.026, 0.047, 0.023);
    b.ball('#fff8de', 0.121 * side + 0.006, 1.424, 0.373, 0.008);
    b.ball(skin, 0.325 * side, 1.364, 0.073, 0.06, 0.074, 0.057);
    b.ball('#f0875e', 0.181 * side, 1.324, 0.315, 0.043, 0.027, 0.015, side * 0.6);
    b.rod(shirt, [0.24 * side, 1, 0.03], [0.36 * side, 0.834, 0.145], 0.1);
    b.rod(skin, [0.36 * side, 0.834, 0.145], [0.287 * side, 1.033, 0.324], 0.063);
    b.ball(skin, 0.287 * side, 1.033, 0.324, 0.084);
    if (id === 1) b.ring('#654128', 0.121 * side, 1.413, 0.371, 0.107, 0.012, 0);
    if (id === 3) b.ball('#ffe5c6', 0.063 * side, 1.291, 0.361, 0.111, 0.042, 0.036, 0, -side * 0.33);
  }
  if (!id) {
    b.ball(color, 0.142, 1.82, -0.099, 0.163);
    b.ring('#ed7649', 0, 1.674, 0.025, 0.327, 0.048, 0.92);
    b.ball('#f19c54', -0.19, 1.769, 0.116, 0.126, 0.076, 0.053);
  }
  if (id === 3) {
    b.post(straw, 0, 1.735, 0, 0.465, 0.073, 0.813);
    b.post(braid, 0, 1.837, 0, 0.274, 0.162, 0.74);
  }
  if (id === 2 || id === 4)
    for (const dir of [-1, 1]) b.ball(color, 0.297 * dir, 1.335, -0.04, 0.118, 0.27, 0.22);
  if (id === 4) {
    daisy(b, 0.267, 1.68, 0.252, 0.108, '#b8dbff');
    daisy(b, 0.331, 1.581, 0.214, 0.075);
  }
  if (id === 2)
    for (let j = 0; j < 3; j++) b.ball(shade, 0.34, 1.197 - j * 0.14, 0.139 + j * 0.022, 0.095, 0.113, 0.11);
  b.mesh(g);
  return g;
}
