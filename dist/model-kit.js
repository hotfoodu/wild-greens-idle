const geometries = new Map();
export const G = (key, make) => {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
};
export function seeded(seed = 42) {
  return (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return a + (seed / 4294967296) * (b - a);
  };
}
