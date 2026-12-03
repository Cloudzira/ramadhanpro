// Panel tambahan di halaman Kalender: tabel imsakiyah (cetak / .ics) dan arah kiblat.
import { prayerSchedule } from '../domain.js';
import { db, ui } from '../store.js';
import { bearingLabel, isFacing } from '../compass.js';
import { IMSAK_COLUMNS, buildICS, buildRows, monthKeys, rangeKeys } from '../imsakiyah.js';
import { fmtDMY, keyOf, keyPlus } from '../util/date.js';
import { esc } from '../util/html.js';

const WEEKDAY = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });
const MONTH = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });
const keyDate = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };

function currentRows() {
  const rs = db.settings.ramadanStart;
  const keys = ui.imsakRange === 'ramadan'
    ? rangeKeys(rs, 30)
    : (() => { const [y, m] = (ui.calMonth || ui.selectedDate.slice(0, 7)).split('-').map(Number); return monthKeys(y, m); })();
  return buildRows(keys, prayerSchedule, rs);
}

export function imsakiyahPanel() {
  const rs = db.settings.ramadanStart, ram = ui.imsakRange === 'ramadan', today = keyOf(new Date());
  const rows = currentRows(), has = rows.some(r => r.schedule);
  const label = ram ? `Ramadhan · ${fmtDMY(rs)} – ${fmtDMY(keyPlus(rs, 29))}` : MONTH.format(keyDate(rows[0].key));
  const range = `<div class="imsak-range no-print" role="group" aria-label="Rentang jadwal"><button type="button" data-action="imsak-range" data-value="month" aria-pressed="${!ram}">Bulan di kalender</button><button type="button" data-action="imsak-range" data-value="ramadan" aria-pressed="${ram}">30 hari Ramadhan</button></div>`;
  const head = `<div class="panel-head"><h2>Jadwal imsakiyah</h2><span class="pill">${esc(label)}</span></div>`;
  if (!has) return `<section class="panel span-12" id="imsakiyah">${head}${range}<p class="muted small">Atur lokasi dan metode perhitungan untuk melihat tabel imsakiyah.</p><button class="btn no-print" data-view="settings">Atur jadwal</button></section>`;
  const body = rows.map(r => {
    const d = keyDate(r.key), t = r.schedule?.times || {};
    const cls = `${r.key === today ? 'today' : ''} ${r.ramadanDay ? 'ramadan' : ''}`.trim();
    return `<tr class="${cls}"><th scope="row">${WEEKDAY.format(d)}, ${d.getDate()}/${d.getMonth() + 1}${r.ramadanDay ? `<small>Ramadhan ${r.ramadanDay}</small>` : ''}</th>${IMSAK_COLUMNS.map(c => `<td>${esc(t[c] || '–')}</td>`).join('')}</tr>`;
  }).join('');
  const s = rows.find(r => r.schedule).schedule;
  return `<section class="panel span-12" id="imsakiyah">${head}${range}<div class="imsak-scroll"><table class="imsak-table"><caption class="sr-only">Jadwal imsakiyah ${esc(label)}</caption><thead><tr><th scope="col">Tanggal</th>${IMSAK_COLUMNS.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div><p class="schedule-meta">${esc(db.settings.city || 'Lokasi tersimpan')} · ${esc(s.method)}${s.manual ? ' + koreksi manual' : ''} · ${esc(s.timezone)}. Cocokkan dengan jadwal masjid atau Kemenag setempat.</p><div class="row-actions no-print"><button class="btn primary" data-action="imsak-print">Cetak / simpan PDF</button><button class="btn" data-action="imsak-ics">Unduh pengingat (.ics)</button></div><p class="muted small no-print" style="margin:10px 0 0">Berkas .ics dibuka di aplikasi Kalender HP; alarmnya tetap berbunyi walau RamadhanPro tertutup.</p></section>`;
}

/** Berkas .ics untuk rentang yang sedang tampil. */
export function imsakiyahICS() {
  const { text, count } = buildICS(currentRows(), { city: db.settings.city });
  const tag = ui.imsakRange === 'ramadan' ? 'ramadhan' : (ui.calMonth || ui.selectedDate.slice(0, 7));
  return { text, count, filename: `ramadhanpro-jadwal-${tag}.ics` };
}

export function qiblaPanel() {
  const s = prayerSchedule();
  const head = '<div class="panel-head"><h2>Arah kiblat</h2><span class="pill">dari lokasi tersimpan</span></div>';
  if (!s) return `<section class="panel span-12" id="qibla">${head}<p class="muted small">Atur lokasi lebih dulu agar arah kiblat bisa dihitung.</p><button class="btn" data-view="settings">Atur lokasi</button></section>`;
  const b = s.qiblaBearing, h = ui.compassOn && ui.compassHeading != null ? ui.compassHeading : null;
  const facing = h != null && isFacing(b, h);
  const status = h == null ? 'Kompas belum aktif: piringan menunjukkan arah kiblat terhadap utara (N).' : facing ? 'Kamu sudah menghadap kiblat.' : 'Putar badan hingga panah kiblat menunjuk ke atas layar.';
  const ticks = Array.from({ length: 12 }, (_, i) => `<line x1="100" y1="${i % 3 === 0 ? 14 : 18}" x2="100" y2="24" transform="rotate(${i * 30} 100 100)"/>`).join('');
  const dial = `<svg class="qibla-svg${facing ? ' facing' : ''}" viewBox="0 0 200 200" role="img" aria-label="Kompas kiblat ${b} derajat dari utara"><circle cx="100" cy="100" r="92" class="q-ring"/><g id="qibla-dial" data-bearing="${b}" transform="rotate(${-(h || 0)} 100 100)"><g class="q-ticks">${ticks}</g><text x="100" y="42" text-anchor="middle" class="q-n">N</text><g transform="rotate(${b} 100 100)"><path class="q-needle" d="M100 30 L110 100 L100 92 L90 100 Z"/><rect class="q-kaaba" x="94" y="22" width="12" height="12" rx="2"/></g></g><circle cx="100" cy="100" r="5" class="q-pin"/></svg>`;
  return `<section class="panel span-12" id="qibla">${head}<div class="qibla-wrap">${dial}<div class="qibla-copy"><strong>${b}° dari utara</strong><span class="muted small">Arah ${bearingLabel(b)}</span><p class="muted small" id="qibla-status" role="status">${status}</p><button class="btn" data-action="compass-toggle">${ui.compassOn ? 'Matikan kompas' : 'Aktifkan kompas'}</button><p class="muted small" style="margin:10px 0 0">Kompas ponsel membaca utara magnetis dan mudah terganggu logam atau magnet. Cocokkan dengan penanda kiblat di masjid atau rumah.</p></div></div></section>`;
}

/** Perbarui piringan tanpa merender ulang seluruh halaman (dipanggil tiap pembacaan sensor). */
export function updateCompassDOM() {
  const dial = document.getElementById('qibla-dial');
  if (!dial) return;
  const b = Number(dial.dataset.bearing), h = ui.compassHeading || 0;
  dial.setAttribute('transform', `rotate(${-h} 100 100)`);
  const facing = isFacing(b, h);
  dial.ownerSVGElement?.classList.toggle('facing', facing);
  const st = document.getElementById('qibla-status');
  if (st) st.textContent = facing ? 'Kamu sudah menghadap kiblat.' : 'Putar badan hingga panah kiblat menunjuk ke atas layar.';
}
