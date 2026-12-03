import test from 'node:test';
import assert from 'node:assert/strict';
import { monthKeys, rangeKeys, buildRows, buildICS, icsFold, icsEscape, icsStamp } from '../src/imsakiyah.js';
import { calculatePrayerSchedule } from '../src/prayer.js';
import { dateFromKey } from '../src/util/date.js';

const sched = key => calculatePrayerSchedule({ latitude: -7.4243, longitude: 109.2302, date: dateFromKey(key), method: 'kemenag', timeZone: 'Asia/Jakarta' });

test('monthKeys: Februari 2027 punya 28 hari, Februari 2028 punya 29', () => {
  assert.equal(monthKeys(2027, 2).length, 28);
  assert.equal(monthKeys(2028, 2).length, 29);
  assert.equal(monthKeys(2027, 12)[30], '2027-12-31');
});

test('rangeKeys: 30 hari berurutan melewati pergantian bulan', () => {
  const k = rangeKeys('2027-02-08', 30);
  assert.equal(k.length, 30);
  assert.equal(k[0], '2027-02-08');
  assert.equal(k[29], '2027-03-09');
});

test('buildRows menandai hari Ramadhan 1–30 dan di luar itu 0', () => {
  const rows = buildRows(['2027-02-07', '2027-02-08', '2027-03-09', '2027-03-10'], () => null, '2027-02-08');
  assert.deepEqual(rows.map(r => r.ramadanDay), [0, 1, 30, 0]);
  assert.equal(rows[0].schedule, null);
});

test('buildICS: imsak hanya pada hari Ramadhan, berbuka memakai label khusus, alarm sahur 30 menit', () => {
  const rows = buildRows(['2027-02-07', '2027-02-08'], sched, '2027-02-08');
  const { text, count } = buildICS(rows, { city: 'Purwokerto', now: Date.UTC(2027, 0, 1) });
  assert.equal(count, 5 + 6);
  assert.match(text, /^BEGIN:VCALENDAR\r\n/);
  assert.match(text, /END:VCALENDAR\r\n$/);
  assert.equal((text.match(/BEGIN:VEVENT/g) || []).length, count);
  assert.equal((text.match(/Waktu berbuka/g) || []).length >= 1, true);
  assert.match(text, /TRIGGER:-PT30M/);
  assert.match(text, /UID:2027-02-08-Imsak@ramadhanpro/);
  assert.doesNotMatch(text, /UID:2027-02-07-Imsak/);
  assert.ok(!/[^\r]\n/.test(text.replace(/\r\n/g, '')), 'hanya CRLF');
});

test('buildICS: baris tanpa jadwal dilewati dan hasilnya tetap berkas valid', () => {
  const { text, count } = buildICS([{ key: '2027-02-08', ramadanDay: 1, schedule: null }]);
  assert.equal(count, 0);
  assert.match(text, /BEGIN:VCALENDAR/);
  assert.doesNotMatch(text, /VEVENT/);
});

test('icsStamp memakai UTC; icsEscape menetralkan karakter khusus', () => {
  assert.equal(icsStamp(Date.UTC(2027, 1, 8, 4, 5, 6)), '20270208T040506Z');
  assert.equal(icsEscape('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
});

test('icsFold melipat baris panjang ≤ 75 oktet per baris', () => {
  const folded = icsFold('DESCRIPTION:' + 'x'.repeat(200));
  for (const part of folded.split('\r\n')) assert.ok(new TextEncoder().encode(part).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ''), 'DESCRIPTION:' + 'x'.repeat(200));
});
