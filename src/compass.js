// Kompas kiblat. Fungsi murni dipisah dari akses sensor agar bisa dites di Node.

const DIRS = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];

/** Arah mata angin dalam bahasa Indonesia untuk sudut 0–360° dari utara. */
export function bearingLabel(deg) {
  const d = ((Number(deg) % 360) + 360) % 360;
  return DIRS[Math.round(d / 45) % 8];
}

/** Sudut jarum kiblat relatif terhadap bagian atas layar saat perangkat menghadap `heading`. */
export function relativeAngle(bearing, heading) {
  return Math.round((((Number(bearing) - Number(heading)) % 360) + 360) % 360);
}

/** Selisih terkecil (0–180°) antara arah hadap dan kiblat; ≤ tolerance dianggap sudah menghadap kiblat. */
export function isFacing(bearing, heading, tolerance = 5) {
  const diff = Math.abs(relativeAngle(bearing, heading));
  return Math.min(diff, 360 - diff) <= tolerance;
}

/** Arah hadap perangkat (derajat dari utara sebenarnya/magnetis) dari event orientasi, atau null. */
export function headingFromEvent(e) {
  if (!e) return null;
  if (typeof e.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading)) return Math.round(e.webkitCompassHeading) % 360;
  if (e.absolute && typeof e.alpha === 'number' && Number.isFinite(e.alpha)) return Math.round((360 - e.alpha) % 360);
  return null;
}

/** Mulai membaca sensor. Mengembalikan fungsi untuk berhenti, atau melempar Error berpesan ramah. */
export async function startCompass(onHeading, win = globalThis.window) {
  if (!win || !('DeviceOrientationEvent' in win)) throw new Error('Perangkat ini tidak menyediakan sensor arah.');
  const Doe = win.DeviceOrientationEvent;
  if (typeof Doe.requestPermission === 'function') {
    const res = await Doe.requestPermission();
    if (res !== 'granted') throw new Error('Izin sensor arah tidak diberikan.');
  }
  const handler = e => { const h = headingFromEvent(e); if (h != null) onHeading(h); };
  const name = 'ondeviceorientationabsolute' in win ? 'deviceorientationabsolute' : 'deviceorientation';
  win.addEventListener(name, handler, true);
  return () => win.removeEventListener(name, handler, true);
}
