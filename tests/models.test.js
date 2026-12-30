import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-vendor.mjs';
const { createLandscape } = await import('../dist/landscape.js');
const { playerModel, equippedTool } = await import('../dist/actors.js');
const { cropObject, createPlants } = await import('../dist/botany.js');
const { PerspectiveCamera, Group, Box3, Vector3 } = await import('three');
const { freshState, ensureField } = await import('../dist/engine.js');
const { fieldLayout } = await import('../dist/field-layout.js');
function inspect(root) {
  root.updateMatrixWorld(true);
  let tris = 0,
    calls = 0;
  root.traverse((obj) => {
    if (!obj.geometry) return;
    const p = obj.geometry.attributes.position;
    assert.ok(p.count > 0 && obj.matrixWorld.elements.every(Number.isFinite));
    if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
    assert.ok(Number.isFinite(obj.geometry.boundingSphere.radius));
    const n = obj.geometry.index?.count ?? p.count;
    if (obj.isMesh) {
      assert.equal(n % 3, 0);
      tris += (n / 3) * (obj.isInstancedMesh ? obj.count : 1);
      calls++;
    }
  });
  return { calls, tris };
}
test('all five terrain, architecture and street fair models build and animate with finite geometry', () => {
  for (let scene = 0; scene < 5; scene++) {
    const env = createLandscape(scene),
      cam = new PerspectiveCamera(),
      s = freshState();
    s.scene = scene;
    const f = ensureField(s);
    const plants = createPlants(env.root, fieldLayout(scene));
    env.update(0, cam, 0, false);
    env.update(56, cam, 5, false);
    plants.update(f, 1, [0]);
    const { calls, tris } = inspect(env.root);
    console.log({ scene, calls, tris });
    assert.ok(tris > 100000 && tris < 1100000);
    assert.ok(calls < 110);
    plants.dispose();
  }
});
test('12 identifiable plant silhouettes, articulated grower and seven tool rigs are bounded', () => {
  const dims = new Set();
  for (let i = 0; i < 12; i++) {
    const m = cropObject(i),
      size = new Box3().setFromObject(m).getSize(new Vector3());
    assert.ok(size.y > 0.19 && size.y < 2);
    dims.add(
      size
        .toArray()
        .map((n) => n.toFixed(3))
        .join(),
    );
  }
  assert.equal(dims.size, 12);
  const grower = playerModel(),
    s = freshState();
  for (let i = 0; i < 7; i++) {
    const tool = equippedTool(i);
    s.tool = i;
    grower.pose(1, 0.016, s, [0], fieldLayout(), false);
    assert.ok(inspect(tool).tris > 10);
    assert.ok(inspect(grower.root).tris > 1000);
  }
});
