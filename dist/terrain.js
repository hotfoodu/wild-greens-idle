import * as T from 'three';
import { Maker, blob, matte, glow, TAU, pebble, tuft, bloom } from './craft.js';

export const CLIMATES = [
  [
    '#429bea',
    '#fff9da',
    '#bee7d2',
    '#fff0c4',
    '#e7c08b',
    ['#509557', '#82b954', '#b3da67'],
    ['#226d53', '#509e4d', '#86bf51', '#b2d861'],
    ['#6da989', '#589995', '#428885'],
  ],
  [
    '#3bb5e6',
    '#fff9ef',
    '#b5e9ea',
    '#fffad9',
    '#e2c08d',
    ['#439d5d', '#73bf56', '#aadb6c'],
    ['#186857', '#4c9c46', '#75b948', '#ade06b'],
    ['#6cb798', '#6ca9a9', '#4e91aa'],
  ],
  [
    '#59aab9',
    '#ddecd1',
    '#90c2ae',
    '#f0ffdb',
    '#c8b18b',
    ['#237d64', '#439764', '#85b465'],
    ['#155c4b', '#358763', '#69ac57', '#a4cd72'],
    ['#518879', '#3b7b76', '#346d76'],
  ],
  [
    '#ab82bd',
    '#ffd894',
    '#efb683',
    '#ffcc84',
    '#edb572',
    ['#818f36', '#b3ad38', '#d7bf49'],
    ['#577639', '#789342', '#99ad42', '#d3b844'],
    ['#b18f6a', '#a6817d', '#8e7391'],
  ],
  [
    '#071349',
    '#466ba2',
    '#325c80',
    '#c3e3ff',
    '#846b60',
    ['#194c56', '#1d7164', '#4d9072'],
    ['#17394d', '#17535c', '#297373', '#42957e'],
    ['#2f566b', '#24485f', '#2c4671'],
  ],
];
const tau = TAU;
export const riverX = (z) => 9.8 + Math.sin(z * 0.13) * 2.1;
export function skyDome(id, root) {
  const p = CLIMATES[id],
    hills = p[7].map((c) => new T.Color(c));
  const sky = new T.Mesh(
    new T.SphereGeometry(146, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        zenith: { value: new T.Color(p[0]) },
        horizon: { value: new T.Color(p[1]) },
        nearRidge: { value: hills[0] },
        farRidge: { value: hills[2] },
        night: { value: id === 4 ? 1 : 0 },
        sunset: { value: id === 3 ? 1 : 0 },
      },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 zenith,horizon,nearRidge,farRidge;uniform float night,sunset;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.545);}
    float peak(float x,float phase){return .41*sin(11.*x+phase)+.23*sin(17.*x-1.5*phase)+.18*sin(26.*x+phase)+.09*sin(48.*x-phase)+.055*cos(78.*x+phase)+.03*sin(183.*x);}
    void main(){
     vec3 d=normalize(v);float a=atan(d.x,-d.z);
     vec3 c=mix(horizon,zenith,smoothstep(-.094,.278,d.y));
     if(night>.5){vec2 uv=d.xz/max(.05,d.y+.08)*51.;
      c+=smoothstep(.965,.999,hash(floor(uv)))*(1.-smoothstep(.014,.195,length(fract(uv)-.5)))*smoothstep(.03,.16,d.y)*2.;}
     vec3 sun=normalize(vec3(mix(-.52,.686,night),mix(.23,.18,max(night,sunset)),-1.));
     float s=length(d-sun);vec3 disc=mix(vec3(1.,.91,.54),vec3(.92,1.,1.),night);
     c+=disc*(.36*exp(-s*11.)+(.94+night)*(1.-smoothstep(.041,.043,s))+.15*exp(-s*29.));
     // The skyline is azimuthal, so it stays continuous through a full orbit.
     float high=.09+peak(a,3.2)*.062,mid=.056+peak(a,1.07)*.045,near=.014+peak(a,6.12)*.048;
     vec3 mist=mix(horizon,zenith,.32);
     vec3 far=mix(farRidge,mist,.46);
     c=mix(c,mix(mist,far,.65+.32*smoothstep(.035,.11,d.y)),1.-smoothstep(high-.001,high+.001,d.y));
     c=mix(c,mix(nearRidge,mist,.42),1.-smoothstep(mid-.001,mid+.001,d.y));
     c=mix(c,nearRidge,1.-smoothstep(near-.001,near+.001,d.y));
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`,
    }),
  );
  sky.renderOrder = -5;
  sky.frustumCulled = false;
  root.add(sky);
  return sky;
}
export function backdrop(root, id, r) {
  const p = CLIMATES[id],
    hills = new Maker(),
    clouds = new Maker(),
    village = new Maker();
  for (let j = 0; j < 37; j++) {
    const a = ((j + r(-0.2, 0.2)) * tau) / 37,
      d = r(39, 48),
      x = Math.sin(a) * d,
      z = Math.cos(a) * d;
    const y = 1.37 + 1.23 * Math.cos(a * 5.82);
    if (j % 4 === 0) {
      const cx = x * 0.858,
        cz = z * 0.858,
        h = r(2.3, 4);
      village.box('#f0d5a3', cx, h * 0.48, cz, 3.3, h, 3.2);
      for (const side of [-1, 1])
        village.box('#43656a', cx + side * 0.94, h + 0.44, cz, 2.16, 0.24, 3.83, 0, -side * 0.477);
      village.box('#54473d', cx, h * 0.42, cz + 1.61, 0.7, h * 0.8, 0.05);
      for (const side of [-1, 1]) village.box('#578589', cx + side, h * 0.57, cz + 1.61, 0.62, 0.83, 0.06);
    }
    for (let k = 0; k < 6; k++)
      hills.clump(
        p[6][k % 3],
        x + r(-5, 5),
        y * r(0.35, 1.1),
        z + r(-5, 5),
        r(2.4, 5.5),
        r(2, 4.6),
        r(2.7, 5.9),
        a + k,
      );
  }
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14,
      cx = Math.sin(a) * 86,
      cz = Math.cos(a) * 86,
      y = r(16, 27);
    for (let j = 0; j < 7; j++) {
      const k = (j - 3) * 2.63;
      clouds.add(
        tuft,
        id === 4 ? '#385579' : id === 3 ? '#ffe6c2' : '#fffef3',
        cx + k * Math.cos(a),
        y - r(0, 1.1),
        cz - k * Math.sin(a),
        r(3.4, 6.1),
        r(1.29, 3.9) * (1.34 - Math.abs(k) * 0.119),
        r(2.27, 5.4),
      );
    }
  }
  const ink = glow.clone();
  ink.fog = false;
  ink.transparent = true;
  ink.opacity = id === 4 ? 0.26 : 0.81;
  ink.depthWrite = false;
  hills.mesh(root, matte, false);
  village.mesh(root, matte, false);
  return clouds.mesh(root, ink, false);
}
function pathDistance(x, z, id) {
  const east = 6.98 + Math.sin(z * 0.27) * 1.18;
  const garden = Math.max(Math.abs(x - east) - 0.62, Math.abs(z - 3.3) - 8.4);
  const market = Math.max(Math.abs(z - (14.99 + Math.sin(x * 0.38) * 1.71)) - 0.925, Math.abs(x + 3) - 13);
  const foot = Math.max(Math.abs(x - (1.35 + Math.sin(z * 0.324) * 1.14)) - 0.69, Math.abs(z - 5.8) - 8.7);
  const meadow = Math.max(Math.abs(z - (0.9 + Math.sin(x * 0.35) * 1.36)) - 0.51, Math.abs(x + 3) - 15);
  return Math.min(
    garden,
    market,
    foot,
    meadow,
    Math.hypot(x + 5, z - 15.7) - 2.97,
    id === 1 ? Math.abs(z + 7) - 0.58 : 10,
  );
}
export function ground(root, id, r) {
  const p = CLIMATES[id],
    geo = new T.PlaneGeometry(112, 112, 224, 224).rotateX(-Math.PI / 2);
  const gp = geo.attributes.position,
    colors = [],
    low = new T.Color(p[5][0]),
    hi = new T.Color(p[5][2]),
    middle = new T.Color(p[5][1]),
    dirt = new T.Color(p[4]),
    sand = new T.Color('#cbbe85');
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i),
      z = gp.getZ(i),
      border = Math.max(0, Math.abs(x + 1) - 26, Math.abs(z - 2.5) - 21.5);
    let h = border * 0.07 * (1.35 + Math.cos(x * 0.18 + z * 0.215)) + 0.002 * Math.sin(x * 3 + z);
    if (id === 1) h -= Math.max(0, Math.min(0.34, (2.54 - Math.abs(x - riverX(z))) * 0.57));
    if (id === 4)
      h -= Math.max(0, Math.min(0.3, (1 - ((x - 10) / 6.43) ** 2 - ((z + 8) / 10.23) ** 2) * 0.99));
    gp.setY(i, h);
    const noise =
      Math.sin(x * 0.46 + Math.cos(z * 0.64)) * Math.cos(z * 0.37) +
      0.47 * Math.cos(x * 1.6 - z * 0.73) +
      0.25 * Math.cos(x * 2.46 + z * 1.48) +
      r(-0.28, 0.28);
    const c = middle.clone().lerp(noise > 0 ? hi : low, 0.13 + Math.abs(noise) * 0.44);
    c.lerp(dirt, 1 - T.MathUtils.smoothstep(pathDistance(x, z, id) + r(-0.22, 0.22), -0.26, 0.51));
    if (id === 1) c.lerp(sand, 1 - T.MathUtils.smoothstep(Math.abs(x - riverX(z)), 2, 3.4));
    c.multiplyScalar(r(0.943, 1.039));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
  m.receiveShadow = true;
  root.add(m);
  const herbs = new Maker(),
    path = new Maker(),
    petals = new Maker();
  for (let i = 0; i < 10800; i++) {
    const x = r(-30, 29),
      z = r(-22, 27),
      d = pathDistance(x, z, id),
      q = r(0, 1);
    if (
      (id === 1 && Math.abs(x - riverX(z)) < 2.37) ||
      (id === 4 && ((x - 10) / 6.34) ** 2 + ((z + 8) / 10.18) ** 2 < 1)
    )
      continue;
    if (d < 0.08) {
      if (i % 2)
        path.add(
          pebble,
          i % 3 ? '#d4995c' : '#f9db9c',
          x,
          0.009,
          z,
          r(0.024, 0.133),
          0.017,
          r(0.024, 0.086),
          0,
          x + z,
        );
      continue;
    }
    const height = (0.075 + 0.073 * (Math.cos(x + z) * 0.7 + 1.4) + q * 0.159) * (d < 0.45 ? 0.57 : 1);
    if (i % 13 === 0) {
      const c =
        id === 4
          ? i % 2
            ? '#89e7d1'
            : '#96aaff'
          : id === 2
            ? '#b2daf0'
            : ['#fff4de', '#fffced', '#ffbc20', '#faaf97', '#ffdf39', '#d0a3fc'][i % 6];
      for (let j = 0; j < (i % 3) + 1; j++) {
        const px = x + 0.127 * j,
          pz = z + Math.sin(j * 4) * 0.13,
          h = height * 0.61 + 0.106 + 0.059 * Math.sin(j);
        petals.tri([px - 0.018, 0.004, pz], [px + 0.018, 0.004, pz], [px + 0.05, h, pz + 0.005], p[5][0]);
        for (let k = 0; k < 5; k++) {
          const a = (k * tau) / 5;
          petals.add(
            bloom,
            c,
            px + 0.05 + Math.sin(a) * 0.047,
            h,
            pz + Math.cos(a) * 0.047,
            0.034,
            0.034,
            0.054,
            -0.37,
            a,
          );
        }
        petals.add(bloom, '#eaa313', px + 0.05, h + 0.023, pz, 0.03);
      }
    }
    if (i % 5 === 0 && d > 1.2) continue;
    for (let k = 0; k < 3; k++) {
      const a = x * 12 + k * 2.389,
        lean = 0.057 + 0.08 * q,
        dx = Math.sin(a) * 0.033,
        dz = Math.cos(a) * 0.033;
      herbs.tri(
        [x - dx, 0.001, z - dz],
        [x + dx, 0.001, z + dz],
        [x + Math.cos(a) * lean, height * (0.72 + 0.14 * k), z - Math.sin(a) * lean],
        p[5][0],
        p[5][0],
        i % 3 ? p[5][2] : p[5][1],
      );
    }
  }
  const wind = { value: 0 },
    grassMat = matte.clone();
  grassMat.onBeforeCompile = (s) => {
    s.uniforms.wind = wind;
    s.vertexShader =
      'uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  transformed.x+=sin(position.x*.84+position.z*.67+wind*1.52)*position.y*position.y*.55;`,
      );
  };
  herbs.mesh(root, grassMat, false);
  path.mesh(root, matte, false);
  petals.mesh(root, matte, false);
  return wind;
}
function tree(b, x, z, w, r, pink, p) {
  const twigs = [],
    C = pink ? ['#c05b68', '#f08790', '#ffa8af', '#ffddce'] : p[6];
  b.rod('#784832', [x, 0, z], [x + 0.116 * w, 2.64 * w, z - 0.14 * w], 0.248 * w, 0.58, 8);
  for (let k = 0; k < 5; k++) {
    const a = k * 2.4;
    b.rod(
      '#69422c',
      [x, 0.47 * w, z],
      [x + Math.sin(a) * w * 0.573, 0.034, z + Math.cos(a) * w * 0.568],
      0.128 * w,
      0.326,
    );
    const tx = x + Math.sin(a) * 1.38 * w,
      y = (2.81 + 0.31 * (k % 3)) * w,
      tz = z + Math.cos(a) * 1.277 * w;
    b.rod(k % 2 ? '#6e4126' : '#805336', [x, 1.65 * w, z], [tx, y, tz], 0.122 * w, 0.31);
    twigs.push([tx, y, tz]);
  }
  twigs.push([x, 4 * w, z]);
  for (let i = 0; i < twigs.length; i++) {
    const [tx, ty, tz] = twigs[i];
    b.clump(C[i % 2], tx, ty + 0.14 * w, tz, 1.355 * w, 1.062 * w, 1.34 * w, i);
    for (let k = 0; k < 5; k++) {
      const a = k * 2.4 + i,
        h = w * r(0.6, 0.966),
        dx = Math.sin(a) * 0.82 * w,
        dz = Math.cos(a) * 0.799 * w;
      b.clump(
        C[((k + i) % 2) + 1 + Number(k > 2)],
        tx + dx,
        ty + h * 0.821,
        tz + dz,
        h * 1.17,
        h * 0.87,
        h * 1.22,
        a,
      );
      for (let j = 0; j < 5; j++) {
        const v = a + j * 1.4;
        b.add(
          pebble,
          C[2 + (j % 2)],
          tx + dx + Math.cos(v) * h * 0.81,
          ty + h * r(1, 1.58),
          tz + dz + Math.sin(v) * h * 0.93,
          0.19 * w,
          0.086 * w,
          0.195 * w,
          -0.4,
          v,
          0.3,
        );
      }
    }
  }
}
export function grove(root, id, r) {
  const p = CLIMATES[id],
    trees = new Maker(),
    shrubs = new Maker();
  const trunks = [
    [
      [-11.3, -3.2, 1.22, 0],
      [-13.2, 4.5, 1.18, 1],
      [11.7, -6, 1.39, 1],
      [15.5, -11, 1, 0],
      [-6, -15, 1, 0],
    ],
    [
      [-13, 1, 1.42, 1],
      [17, -4, 1.22, 1],
      [4, -14, 1.25, 0],
    ],
    [
      [-20, -16, 1.1, 0],
      [17, -16, 1.1, 0],
    ],
    [
      [-14, 2, 1.25, 0],
      [15, -1, 1.32, 1],
    ],
    [
      [-15, 1, 1.42, 1],
      [17, 6, 1.26, 0],
      [12, -18, 1.39, 1],
    ],
  ][id];
  for (const [x, z, s, pink] of trunks) {
    tree(trees, x, z, s, r, pink, p);
    blob(root, x, z, s * 6, s * 4, 0.29);
  }
  for (let i = 0; i < 68; i++) {
    const x = i < 22 ? -32 + i * 3 + r(-1, 1) : i < 44 ? -31 + (i % 22) * 3 : i % 2 ? -28 : 27,
      z = i < 22 ? -22 - r(0, 5) : i < 44 ? 28 + r(0, 5) : -20 + (i - 44) * 2;
    if (id === 3 && z < 0 && Math.abs(x) < 25) continue;
    if ((i * 17) % 10 < 3 || (id === 1 && Math.abs(x - riverX(z)) < 3.5)) continue;
    const h = r(2.2, 5.1) * (z < 0 && Math.abs(x) < 16 ? 0.77 : 1);
    trees.post('#684634', x, h * 0.32, z, 0.205, h * 0.67, 0.75);
    for (let j = 0; j < 7; j++)
      trees.clump(
        p[6][j % 3],
        x + Math.sin(j * 2.41) * 1.2,
        h * 0.65 + j * 0.251,
        z + Math.cos(j * 2.41),
        r(1.22, 2.42),
        r(1.41, 2.2),
        r(1.25, 2.27),
      );
  }
  for (let i = 0; i < 295; i++) {
    const a = i * 2.399,
      x = i < 211 ? Math.sin(a) * r(27, 32) : r(-26, 24),
      z = i < 211 ? Math.cos(a) * r(24, 29) + 2 : r(-18, -10);
    if (
      (Math.abs(x) < 25 && z > -19 && z < 24 && i < 211) ||
      (id === 3 && z < -6.5) ||
      (id === 1 && Math.abs(x - riverX(z)) < 3.38)
    )
      continue;
    if (
      (id === 1 && ((x > 8 && x < 19 && z < -8) || Math.hypot(x + 11, z + 16) < 4.2)) ||
      (id === 2 && (Math.hypot(x + 18, z + 14) < 4.9 || Math.hypot(x - 12, z + 15) < 4.3)) ||
      (id === 0 && (Math.hypot(x + 16, z + 16) < 4.3 || Math.hypot(x - 16.4, z + 16) < 5.2)) ||
      (id === 4 && (Math.hypot(x + 12.7, z + 13) < 3.5 || ((x - 10) / 7.9) ** 2 + ((z + 8) / 11.8) ** 2 < 1))
    )
      continue;
    const s = r(0.28, i < 211 ? 1.43 : 0.89);
    for (let j = 0; j < 4; j++)
      shrubs.clump(
        p[6][j % 3],
        x + Math.sin(j * 2.37) * s * 0.489,
        s * (0.2 + 0.136 * j),
        z + Math.cos(j * 2.37) * s * 0.52,
        s * 0.769,
        s * 0.56,
        s * 0.61,
        j,
      );
    if (i % 3 === 0) shrubs.add(tuft, '#a7a48a', x + 1, 0.27, z - 0.26, s, s * 0.56, s * 0.7, 0, a);
  }
  trees.mesh(root, matte);
  shrubs.mesh(root, matte);
}
