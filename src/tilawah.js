// Target khatam: menghitung kemajuan tilawah selama 30 hari Ramadhan. Logika murni.
import { dateDiff, keyPlus } from './util/date.js';

export const PAGES_PER_JUZ = 20; // mushaf standar 604 halaman ≈ 30 juz × 20 halaman

/**
 * @param days  db.days (kunci tanggal -> { pages })
 * @param goalJuz  target juz selama Ramadhan (30 = 1 khatam)
 */
export function tilawahProgress({ days = {}, startKey, todayKey, goalJuz = 30, length = 30 }) {
  const goalPages = Math.max(0, Math.round(Number(goalJuz) * PAGES_PER_JUZ)) || 0;
  const endKey = keyPlus(startKey, length - 1);
  let read = 0;
  for (const [key, rec] of Object.entries(days)) {
    if (key >= startKey && key <= endKey) read += Math.max(0, Number(rec?.pages) || 0);
  }
  const started = todayKey >= startKey;
  const elapsed = started ? Math.min(length, dateDiff(startKey, todayKey) + 1) : 0;
  const daysLeft = !started ? length : Math.max(0, dateDiff(todayKey, endKey) + 1);
  const remainPages = Math.max(0, goalPages - read);
  const perDay = daysLeft > 0 ? Math.ceil(remainPages / daysLeft) : remainPages;
  const rate = elapsed > 0 ? read / elapsed : 0;
  const projected = Math.round(rate * length);
  let status;
  if (!goalPages) status = 'none';
  else if (read >= goalPages) status = 'done';
  else if (!started) status = 'upcoming';
  else if (daysLeft === 0) status = 'ended';
  else status = projected >= goalPages ? 'on-track' : 'behind';
  return {
    goalPages, read, remainPages, daysLeft, elapsed, perDay, status, projected,
    pct: goalPages ? Math.min(100, Math.round((read / goalPages) * 100)) : 0,
    juzRead: Math.round((read / PAGES_PER_JUZ) * 10) / 10,
  };
}
