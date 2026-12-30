// Hints always refer to permanent places. The animals move only a little
// around their home so finding one doesn't depend on time or random chance.
export const WILDLIFE = [
  {
    name: '芦花母鸡',
    hint: '沿着石头小路走到井台前，看一眼草地。',
    line: '它把找到的第一粒谷子留给了身后两个毛茸茸的小尾巴。',
    x: 6.26,
    z: 3.12,
    watch: [4, 8.24],
  },
  {
    name: '溪水白鸭',
    hint: '木桥南边的浅滩上，有一串小小的水波。',
    line: '白鸭从不走桥。它顺水漂了一段，又费劲地游回来。',
    x: 9.16,
    z: -2.1,
    watch: [4.94, 1.71],
  },
  {
    name: '竹影白兔',
    hint: '西边竹亭前的石灯旁，有一双长耳朵。',
    line: '石灯还没亮，兔子已经在竹间挑好最嫩的叶尖。',
    x: -16.24,
    z: -9.02,
    watch: [-12.6, -5.17],
  },
  {
    name: '蹑足赤狐',
    hint: '到风车以东的篱笆前，看草间的白尾尖。',
    line: '晚霞里它和麦穗一个颜色。只有尾巴尖，白得像一小片云。',
    x: -4.19,
    z: -4.92,
    watch: [-1.93, 0.22],
  },
  {
    name: '守夜角鸮',
    hint: '荷塘西边，月光照着一截矮树桩。',
    line: '它听了一夜的蛙声，清早才肯合眼。',
    x: 2.38,
    z: -4.52,
    watch: [-0.99, 0.43],
  },
];
const MAX_THUMB = 86000;
// Only thumbnails produced by a canvas as small lossy WebP frames are accepted.
// Do not forward free-form data URLs from imported saves to the web view.
export function validThumb(data) {
  if (
    typeof data !== 'string' ||
    data.length > MAX_THUMB ||
    !/^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+={0,2}$/.test(data)
  )
    return false;
  try {
    const raw = atob(data.slice(23));
    const u16 = (i) => raw.charCodeAt(i) + raw.charCodeAt(i + 1) * 256;
    const u32 = (i) => u16(i) + 65536 * u16(i + 2);
    if (raw.slice(0, 4) !== 'RIFF' || raw.slice(8, 12) !== 'WEBP' || u32(4) !== raw.length - 8) return false;
    // Chromium may wrap a VP8 image in VP8X to retain its ICC colour profile.
    let offset = 12;
    if (raw.slice(12, 16) === 'VP8X') {
      if (
        u32(16) !== 10 ||
        raw.charCodeAt(20) !== 32 ||
        u16(24) !== 351 ||
        raw.charCodeAt(26) ||
        u16(27) !== 197 ||
        raw.charCodeAt(29)
      )
        return false;
      if (raw.slice(30, 34) !== 'ICCP' || u32(34) > 8192) return false;
      offset = 38 + u32(34) + (u32(34) % 2);
    }
    const size = u32(offset + 4);
    return (
      raw.slice(offset, offset + 4) === 'VP8 ' &&
      size > 12 &&
      offset + 8 + size + (size % 2) === raw.length &&
      raw.slice(offset + 11, offset + 14) === '\x9d\x01\x2a' &&
      u16(offset + 14) === 352 &&
      u16(offset + 16) === 198
    );
  } catch {
    return false;
  }
}
export function restoreAlbum(src) {
  return WILDLIFE.map((_, i) => {
    const p = src?.[i];
    return validThumb(p?.image) && Number.isSafeInteger(p.season) && p.season >= 1
      ? { image: p.image, season: p.season }
      : null;
  });
}
export function remember(s, image) {
  if (!validThumb(image)) return false;
  s.fair.album[s.scene] = { image, season: s.season };
  return true;
}
export const photos = (s) => s.fair.album.filter(Boolean).length;
