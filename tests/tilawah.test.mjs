import test from 'node:test';
import assert from 'node:assert/strict';
import { tilawahProgress, PAGES_PER_JUZ } from '../src/tilawah.js';
import { bearingLabel, relativeAngle, isFacing, headingFromEvent, startCompass } from '../src/compass.js';

const base = { startKey: '2027-02-08', goalJuz: 30 };

test('target 30 juz = 600 halaman; sebelum Ramadhan belum ada hari terlewati', () => {
  const p = tilawahProgress({ ...base, days: {}, todayKey: '2027-02-01' });
  assert.equal(p.goalPages, 30 * PAGES_PER_JUZ);
  assert.equal(p.status, 'upcoming');
  assert.equal(p.daysLeft, 30);
  assert.equal(p.perDay, 20);
});

test('hanya halaman dalam jendela 30 hari yang dihitung', () => {
  const days = { '2027-02-07': { pages: 99 }, '2027-02-08': { pages: 20 }, '2027-02-09': { pages: 25 }, '2027-03-10': { pages: 50 } };
  const p = tilawahProgress({ ...base, days, todayKey: '2027-02-09' });
  assert.equal(p.read, 45);
  assert.equal(p.elapsed, 2);
  assert.equal(p.daysLeft, 29);
  assert.equal(p.remainPages, 555);
  assert.equal(p.perDay, Math.ceil(555 / 29));
});

test('status: on-track, behind, done, ended, none', () => {
  const days = { '2027-02-08': { pages: 25 } };
  assert.equal(tilawahProgress({ ...base, days, todayKey: '2027-02-08' }).status, 'on-track');
  assert.equal(tilawahProgress({ ...base, days: { '2027-02-08': { pages: 5 } }, todayKey: '2027-02-08' }).status, 'behind');
  assert.equal(tilawahProgress({ ...base, days: { '2027-02-08': { pages: 600 } }, todayKey: '2027-02-10' }).status, 'done');
  assert.equal(tilawahProgress({ ...base, days: {}, todayKey: '2027-03-20' }).status, 'ended');
  assert.equal(tilawahProgress({ ...base, goalJuz: 0, days: {}, todayKey: '2027-02-10' }).status, 'none');
});

test('nilai tak valid tidak merusak hitungan', () => {
  const p = tilawahProgress({ ...base, days: { '2027-02-08': { pages: 'abc' }, '2027-02-09': { pages: -4 } }, todayKey: '2027-02-09', goalJuz: 'x' });
  assert.equal(p.read, 0);
  assert.equal(p.status, 'none');
});

test('bearingLabel dan relativeAngle', () => {
  assert.equal(bearingLabel(295), 'barat laut');
  assert.equal(bearingLabel(0), 'utara');
  assert.equal(bearingLabel(359), 'utara');
  assert.equal(bearingLabel(-90), 'barat');
  assert.equal(relativeAngle(295, 10), 285);
  assert.equal(relativeAngle(10, 295), 75);
});

test('isFacing: toleransi melingkar di sekitar 0°/360°', () => {
  assert.equal(isFacing(295, 297), true);
  assert.equal(isFacing(2, 358), true);
  assert.equal(isFacing(295, 200), false);
});

test('headingFromEvent: iOS webkitCompassHeading dan Android absolute', () => {
  assert.equal(headingFromEvent({ webkitCompassHeading: 123.4 }), 123);
  assert.equal(headingFromEvent({ absolute: true, alpha: 90 }), 270);
  assert.equal(headingFromEvent({ absolute: false, alpha: 90 }), null);
  assert.equal(headingFromEvent(null), null);
});

test('startCompass: menolak ramah tanpa sensor atau tanpa izin', async () => {
  await assert.rejects(() => startCompass(() => {}, {}), /sensor arah/);
  const win = { DeviceOrientationEvent: { requestPermission: async () => 'denied' }, addEventListener() {}, removeEventListener() {} };
  await assert.rejects(() => startCompass(() => {}, win), /Izin sensor/);
  let added = 0, removed = 0, handler;
  const ok = { DeviceOrientationEvent: {}, ondeviceorientationabsolute: null, addEventListener: (n, h) => { added++; handler = h; }, removeEventListener: () => { removed++; } };
  const seen = [];
  const stop = await startCompass(h => seen.push(h), ok);
  handler({ absolute: true, alpha: 180 });
  stop();
  assert.deepEqual(seen, [180]);
  assert.equal(added, 1); assert.equal(removed, 1);
});
