// Translate the eye and its orbit centre together. Player movement must never
// change the chosen camera angle, distance or height above the player.
export function followCamera(eye, target, player, reset = false, portrait = false, offset = null) {
  const anchor = { x: player.x, y: (player.y || 0) + 0.85, z: player.z };
  if (reset) {
    const scale = portrait ? 1.1 : 1;
    const [x, y, z] = offset ?? [13, 18, 23];
    eye.x = anchor.x + x * scale;
    eye.y = anchor.y + y * scale;
    eye.z = anchor.z + z * scale;
  } else {
    eye.x += anchor.x - target.x;
    eye.y += anchor.y - target.y;
    eye.z += anchor.z - target.z;
  }
  target.x = anchor.x;
  target.y = anchor.y;
  target.z = anchor.z;
}
