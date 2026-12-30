import * as T from 'three';
import { Maker, matte, glow, TAU, pebble, tuft, daisy } from './craft.js';
import { cottage, pavilion, lantern, fence } from './architecture.js';
import { riverX } from './terrain.js';
import { terraces, bambooGrove } from './foothills.js';
const wood = '#a45b2b',
  oak = '#d38a42',
  bark = '#6e4126',
  tile = '#396166';
function water(root, id, r, animated) {
  const g = new T.BufferGeometry(),
    points = [],
    ix = [];
  if (id === 1) {
    for (let i = 0; i <= 90; i++) {
      const z = i - 45,
        x = riverX(z),
        w = 2.461 + 0.1 * Math.sin(z * 0.89);
      points.push(x - w, 0.014, z, x + w, 0.014, z);
      if (i !== 90) {
        const j = i * 2;
        ix.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
      }
    }
  } else {
    points.push(10, 0.013, -8);
    for (let j = 0; j <= 72; j++) {
      const a = (j * TAU) / 72;
      points.push(10 + Math.cos(a) * 6.421, 0.016, -8 + Math.sin(a) * 10.223);
      if (j) ix.push(0, j + 1, j);
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const w = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time: { value: 0 }, night: { value: id === 4 ? 1 : 0 } },
    vertexShader: `varying vec3 pos;
   void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 pos;uniform float time,night;
   void main(){vec2 p=pos.xz;float v=sin(p.y*14.+time*2.5+sin(p.x*5.))*.26+sin(p.x*4.-time*1.25+p.y*7.2)*.2+cos(p.y*7.+p.x*2.3+time)*.36;
   vec3 c=mix(vec3(.22,.68,.78),vec3(.47,.846,.775),.5+sin(p.x+p.y+time*.51)*.25+v*.3);
   c=mix(c,vec3(.093,.314,.41)+vec3(.13,.25,.23)*(.6+.3*sin(p.y*2.4)+v),night);
   float dist=night>.5?length((p-vec2(10.,-8.))/vec2(6.42,10.23)):abs(p.x-9.8-sin(p.y*.13)*2.1)/2.45;
   c+=vec3(.25,.214,.17)*smoothstep(.64,1.,dist);
   c+=vec3(.58,.61,.53)*(smoothstep(.61,.77,v)+smoothstep(.967,.996,dist+v*.074));
   gl_FragColor=vec4(c,1.); }`,
  });
  root.add(new T.Mesh(g, w));
  animated.push((t) => (w.uniforms.time.value = t));
  const stones = new Maker(),
    pads = new Maker();
  for (let j = 0; j < 114; j++) {
    const a = (j * TAU) / 114,
      z = id === 1 ? r(-26, 26) : -8 + Math.sin(a) * 10.19,
      x = id === 1 ? riverX(z) + (j % 2 ? 1 : -1) * r(2.34, 2.52) : 10 + Math.cos(a) * 6.419,
      s = r(0.113, 0.433);
    if (id === 1 && Math.abs(z + 7) < 1) continue;
    stones.add(
      tuft,
      id === 4 ? '#55747d' : j % 3 ? '#909779' : '#b7ab88',
      x,
      s * 0.153,
      z,
      s,
      s * 0.61,
      s * 0.774,
      0,
      a,
    );
    if (j % 3 === 0)
      for (let k = 0; k < 5; k++)
        stones.tri(
          [x - 0.042, 0.033, z],
          [x + 0.042, 0.033, z],
          [x + Math.sin(k * 2.414) * 0.22, r(0.295, 0.819), z + Math.cos(k * 2.41) * 0.225],
          '#517e39',
          '#578347',
          '#abd94b',
        );
  }
  if (id === 4) {
    for (let j = 0; j < 31; j++) {
      const a = j * 2.4,
        rr = r(0.515, 0.899),
        x = 10 + Math.cos(a) * 6 * rr,
        z = -8 + Math.sin(a) * 10 * rr;
      stones.add(tuft, '#488b6f', x, 0.04, z, 0.404, 0.045, 0.363, 0, a);
      if (j % 3) continue;
      for (let k = 0; k < 8; k++)
        pads.add(
          pebble,
          '#ffd3e1',
          x + Math.sin(k * 0.785) * 0.133,
          0.146,
          z + Math.cos(k * 0.785) * 0.133,
          0.084,
          0.087,
          0.148,
          -0.622,
          k * 0.785,
        );
      pads.add(tuft, '#ffdc75', x, 0.159, z, 0.09);
    }
    pads.mesh(root, glow, false);
  }
  stones.mesh(root, matte, false);
}
export function landmarks(root, id, r, animated) {
  const b = new Maker(),
    lit = new Maker();
  if (id === 0) {
    cottage(b, 5.8, -7.8);
    cottage(b, -16, -16, 0.94);
    cottage(b, 16.4, -16, 1.18, '#516e64');
    fence(b, -10.7, -3.12, 4);
    fence(b, -1.44, -3.12, 2);
    fence(b, -10.7, -3.12, 2, Math.PI / 2);
    fence(b, 3, -12.1, 7);
    fence(b, -23, 23.6, 5);
    for (let i = 0; i < 9; i++) {
      const x = 2.446 + i * 0.543;
      b.add(tuft, '#41803b', x, 0.28, -4.632, 0.449, 0.39, 0.474);
      for (let k = 0; k < 3; k++)
        daisy(
          b,
          x + Math.sin(k * 2.3) * 0.24,
          r(0.53, 0.76),
          -4.566 + Math.cos(k * 2.2) * 0.124,
          0.104,
          i % 2 ? '#fff1ca' : '#ff9766',
        );
    }
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 12; i++) {
        const a = ((i + (j % 2) * 0.5) * TAU) / 12;
        b.box(
          i % 3 ? '#a9a28d' : '#ded1ac',
          11 + Math.sin(a) * 0.696,
          0.108 + j * 0.204,
          -1 + Math.cos(a) * 0.696,
          0.356,
          0.199,
          0.256,
          a,
        );
      }
    for (const d of [-1, 1]) {
      b.post(wood, 11 + 0.79 * d, 1.218, -1, 0.082, 2.435);
      b.box(tile, 11 + 0.512 * d, 2.424, -1, 1.246, 0.141, 1.989, 0, -d * 0.461);
    }
    b.rod(bark, [10.101, 1.738, -1], [11.944, 1.738, -1], 0.083);
    b.rod(oak, [11, 1.756, -1], [11, 0.759, -1], 0.013);
    b.post(wood, 11, 0.836, -1, 0.214, 0.394, 1.138);
    for (let i = 0; i < 19; i++) {
      const z = -3.444 + i * 0.741,
        x = 6.98 + Math.sin(z * 0.27) * 1.18;
      for (let j = 0; j < 2; j++)
        b.add(
          tuft,
          j % 2 ? '#b3aa8c' : '#c2b99d',
          x - 0.314 + 0.642 * j,
          0.029,
          z + r(-0.127, 0.118),
          r(0.32, 0.49),
          0.058,
          r(0.357, 0.469),
          0,
          r(0, TAU),
        );
    }
    const smoke = new Maker();
    for (let j = 0; j < 5; j++)
      smoke.add(tuft, '#fffdeb', Math.sin(j) * 0.107, j * 0.412, 0.047, 0.186 + 0.042 * j);
    const mist = glow.clone();
    mist.transparent = true;
    mist.opacity = 0.32;
    mist.depthWrite = false;
    const plume = smoke.mesh(root, mist, false);
    animated.push((t) =>
      plume.position.set(4.34 + Math.sin(t * 0.9) * 0.24, 5.91 + Math.sin(t) * 0.12, -8.77),
    );
  } else if (id === 1) {
    water(root, id, r, animated);
    cottage(b, 15.43, -14.28, 1.04);
    cottage(b, -11.18, -16, 0.79);
    const x = riverX(-7);
    for (let j = -9; j <= 9; j++)
      b.box(j % 2 ? '#ce8b48' : '#a96138', x + j * 0.376, 0.241, -7, 0.37, 0.138, 1.683);
    for (const side of [-1, 1]) {
      for (const dir of [-1, 1]) {
        b.post(bark, x + dir * 3.368, 0.671, -7 + side * 0.848, 0.084, 1.35);
        b.post(oak, x + dir * 3.368, 1.346, -7 + side * 0.848, 0.11, 0.082);
      }
      b.box(wood, x, 1.119, -7 + side * 0.836, 6.944, 0.098, 0.107);
      for (let i = -3; i <= 3; i++) b.post(wood, x + i * 0.834, 0.716, -7 + side * 0.839, 0.047, 0.839);
    }
    const wheel = new Maker();
    for (const side of [-1, 1]) {
      wheel.ring(wood, side * 0.345, 0, 0, 1.479, 0.088, 0, Math.PI / 2, 0, 28);
      for (let j = 0; j < 12; j++) {
        const a = (j * TAU) / 12,
          y = Math.sin(a),
          z = Math.cos(a);
        wheel.rod(bark, [side * 0.345, 0, 0], [side * 0.345, y * 1.471, z * 1.471], 0.047);
        if (side === 1) wheel.box(oak, 0, y * 1.47, z * 1.47, 0.888, 0.412, 0.107, 0, 0, -a);
      }
    }
    wheel.rod(bark, [-0.586, 0, 0], [1.433, 0, 0], 0.156);
    const m = wheel.mesh(root);
    m.position.set(11.471, 1.477, -13.092);
    animated.push((t) => (m.rotation.x = -t * 0.46));
    fence(b, -12.28, 22.9, 8);
  } else if (id === 2) {
    bambooGrove(root, r, animated);
    pavilion(b, -18, -14);
    pavilion(b, 12, -15);
    for (const x of [-15, -10.12, 4.64, 13.72])
      for (let j = 0; j < 4; j++) {
        const z = -13 + j * 5 + (x === -15 && j === 1 ? 1.92 : 0);
        b.post('#759289', x, 0.41, z, 0.122, 0.782, 0.786);
        b.box('#9dafa3', x, 0.819, z, 0.397, 0.089, 0.4);
        lit.box('#ffe8a4', x, 1.032, z, 0.247, 0.331, 0.247);
        b.post('#697e71', x, 1.286, z, 0.351, 0.196, 0.296, 4);
      }
    b.ring('#91a498', 6, 0.395, -6, 0.575, 0.168);
    b.rod('#89934b', [5.6, 0.01, -6.775], [5.6, 1.294, -6.775], 0.084);
    b.rod('#adc057', [5.557, 1.277, -6.791], [6.127, 1.186, -6.022], 0.078);
  } else if (id === 3) {
    terraces(root, b, r, animated);
    fence(b, 12.2, -6.311, 7);
    fence(b, -22, -6.311, 13);
  } else {
    water(root, id, r, animated);
    pavilion(b, -12.7, -13);
    for (let j = 0; j < 25; j++)
      b.box(j % 2 ? '#956448' : '#81533a', -1.127 + j * 0.321, 0.22, 1.756, 0.312, 0.166, 1.812);
    for (const x of [-1, 2, 5.8]) for (const z of [0.887, 2.592]) b.post('#804a33', x, 0.55, z, 0.087, 1.038);
    const amber = [];
    for (let j = 0; j < 18; j++) {
      const x = j % 2 ? -0.9 - j : 5 + j * 0.966,
        z = j % 2 ? -12 + Math.sin(j) * 3 : 4.85 + Math.sin(j * 0.6) * 2.793;
      b.post(wood, x, 1.253, z, 0.079, 2.579);
      b.box(wood, x, 2.53, z, 0.84, 0.085, 0.101);
      lantern(b, lit, x + 0.282, 2.021, z, 0.746, j % 3 ? '#ffb942' : '#f9936b');
      amber.push(x + 0.282, 2.021, z);
    }
    const lightData = new T.BufferGeometry();
    lightData.setAttribute('position', new T.Float32BufferAttribute(amber, 3));
    const fireGlow = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        'void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(1570./-p.z,3.,244.);}',
      fragmentShader:
        'void main(){float f=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.485,.089,.695*f*f);}',
    });
    root.add(new T.Points(lightData, fireGlow));
  }
  b.mesh(root);
  if (lit.i.length) lit.mesh(root, glow, false);
}
