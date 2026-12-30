import * as T from 'three';
import { cropObject as cropModel } from './botany.js';

// Shared prototypes keep a burst bounded even with eighteen crops per batch.
export function createHarvestEffects(scene, backpack) {
  const root = new T.Group();
  root.name = 'harvestFeedback';
  scene.add(root);
  const prototypes = new Map(),
    flights = [],
    soil = [],
    soilGeo = new T.IcosahedronGeometry(0.055, 0),
    soilMat = new T.MeshStandardMaterial({ color: '#9b8760', roughness: 1 });
  return {
    emit(type, position, quality = 0) {
      if (!prototypes.has(type)) prototypes.set(type, cropModel(type));
      while (flights.length >= 24) root.remove(flights.shift().mesh);
      const mesh = prototypes.get(type).clone(true);
      mesh.position.set(position.x, position.y + 0.15, position.z);
      mesh.scale.setScalar(0.55 + quality * 0.08);
      root.add(mesh);
      flights.push({ mesh, start: mesh.position.clone(), age: 0, scale: 0.55 + quality * 0.08 });
      for (let i = 0; i < 5 && soil.length < 90; i++) {
        const m = new T.Mesh(soilGeo, soilMat);
        m.position.set(position.x, position.y + 0.06, position.z);
        root.add(m);
        const a = i * 2.4;
        soil.push({
          mesh: m,
          age: 0,
          v: new T.Vector3(Math.cos(a) * 0.7, 1.1 + i * 0.12, Math.sin(a) * 0.7),
        });
      }
    },
    update(dt) {
      const end = new T.Vector3();
      backpack.getWorldPosition(end);
      end.y += 0.42;
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i];
        f.age += dt;
        const u = Math.min(1, f.age / 0.8),
          e = u * u * (3 - 2 * u);
        f.mesh.position.lerpVectors(f.start, end, e);
        f.mesh.position.y += Math.sin(u * Math.PI) * 1.2;
        f.mesh.rotation.y += dt * 3;
        f.mesh.scale.setScalar(f.scale * (1 - u * 0.72));
        if (u === 1) {
          root.remove(f.mesh);
          flights.splice(i, 1);
        }
      }
      for (let i = soil.length - 1; i >= 0; i--) {
        const p = soil[i];
        p.age += dt;
        p.v.y -= dt * 4;
        p.mesh.position.addScaledVector(p.v, dt);
        p.mesh.rotation.x += dt * 4;
        p.mesh.scale.setScalar(Math.max(0, 1 - p.age / 0.55));
        if (p.age >= 0.55) {
          root.remove(p.mesh);
          soil.splice(i, 1);
        }
      }
    },
    clear() {
      for (const p of [...flights, ...soil]) root.remove(p.mesh);
      flights.length = 0;
      soil.length = 0;
    },
    get count() {
      return flights.length;
    },
  };
}
