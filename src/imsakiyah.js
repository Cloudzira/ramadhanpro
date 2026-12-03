// Jadwal imsakiyah dan ekspor pengingat (.ics). Logika murni tanpa DOM supaya mudah dites.
import { dateDiff, keyPlus } from './util/date.js';

export const IMSAK_COLUMNS = ['Imsak', 'Subuh', 'Terbit', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'];
const ALARM_NAMES = ['Imsak', 'Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'];

/** Semua kunci tanggal 'YYYY-MM-DD' pada bulan Masehi tertentu (month 1–12). */
export function monthKeys(year, month) {
  const total = new Date(year, month, 0).getDate();
  const pad = n => String(n).padStart(2, '0');
  return Array.from({ length: total }, (_, i) => `${year}-${pad(month)}-${pad(i + 1)}`);
}

/** `count` hari berurutan mulai dari `startKey`. */
export function rangeKeys(startKey, count = 30) {
  return Array.from({ length: count }, (_, i) => keyPlus(startKey, i));
}

/** Baris tabel: { key, ramadanDay (0 jika di luar Ramadhan), schedule|null }. */
export function buildRows(keys, scheduleFor, ramadanStart, length = 30) {
  return keys.map(key => {
    const n = ramadanStart ? dateDiff(ramadanStart, key) + 1 : 0;
    return { key, ramadanDay: n >= 1 && n <= length ? n : 0, schedule: scheduleFor(key) || null };
  });
}

const pad2 = n => String(n).padStart(2, '0');
export function icsStamp(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`;
}

export function icsEscape(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Lipat baris > 75 oktet sesuai RFC 5545 (lanjutan diawali satu spasi). */
export function icsFold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out = [];
  let current = '';
  let size = 0;
  let limit = 75;
  for (const ch of line) {
    const w = new TextEncoder().encode(ch).length;
    if (size + w > limit) { out.push(current); current = ' '; size = 1; limit = 75; }
    current += ch; size += w;
  }
  out.push(current);
  return out.join('\r\n');
}

function eventLines({ uid, stamp, start, summary, description, alarms }) {
  const lines = [
    'BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${stamp}`, `DTSTART:${icsStamp(start)}`, `DTEND:${icsStamp(start + 10 * 60_000)}`,
    `SUMMARY:${icsEscape(summary)}`, `DESCRIPTION:${icsEscape(description)}`, 'TRANSP:TRANSPARENT',
  ];
  for (const a of alarms) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(a.text)}`, `TRIGGER:-PT${a.minutes}M`, 'END:VALARM');
  lines.push('END:VEVENT');
  return lines;
}

/**
 * Berkas kalender (.ics) berisi waktu shalat (dan imsak) dengan alarm bawaan kalender,
 * sehingga pengingat tetap berbunyi walau aplikasi tertutup.
 * @param rows hasil buildRows; baris tanpa jadwal dilewati.
 */
export function buildICS(rows, { city = '', now = Date.now(), sahurMinutes = 30 } = {}) {
  const stamp = icsStamp(now);
  const where = city ? ` (${city})` : '';
  const note = 'Dihitung RamadhanPro di perangkat. Cocokkan dengan jadwal masjid atau Kemenag setempat.';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RamadhanPro//Jadwal Shalat//ID', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:RamadhanPro - Jadwal shalat'];
  let count = 0;
  for (const row of rows) {
    const epoch = row.schedule?.epoch;
    if (!epoch) continue;
    for (const name of ALARM_NAMES) {
      const at = epoch[name];
      if (!Number.isFinite(at)) continue;
      if (name === 'Imsak' && !row.ramadanDay) continue;
      const berbuka = name === 'Maghrib' && row.ramadanDay;
      const label = name === 'Imsak' ? 'Waktu imsak' : berbuka ? 'Waktu berbuka' : `Waktu ${name}`;
      const alarms = [{ minutes: 0, text: `${label}${where}` }];
      if (name === 'Imsak') alarms.unshift({ minutes: sahurMinutes, text: `Sahur: imsak ${sahurMinutes} menit lagi` });
      lines.push(...eventLines({ uid: `${row.key}-${name}@ramadhanpro`, stamp, start: at, summary: `${label}${where}`, description: note, alarms }));
      count += 1;
    }
  }
  lines.push('END:VCALENDAR');
  return { text: lines.map(icsFold).join('\r\n') + '\r\n', count };
}
