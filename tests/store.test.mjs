import test from 'node:test';
import assert from 'node:assert/strict';
import { db, ui, defaults, replaceDb, mergeSnapshot, flags } from '../src/store.js';

test('db adalah satu objek tetap: replaceDb mengganti isi tanpa mengganti identitas', () => {
  const ref = db;
  replaceDb({ marker: 1, settings: { theme: 'muslimah' } });
  assert.equal(db, ref);
  assert.equal(db.marker, 1);
  replaceDb(mergeSnapshot({}));
  assert.equal(db.marker, undefined, 'kunci lama harus hilang');
  assert.equal(db.settings.theme, defaults.settings.theme);
});

test('mergeSnapshot melengkapi data lama dengan nilai bawaan', () => {
  const merged = mergeSnapshot({ days: { '2027-02-19': { pages: 2 } }, settings: { displayName: 'Aisyah' } });
  assert.equal(merged.days['2027-02-19'].pages, 2);
  assert.equal(merged.settings.displayName, 'Aisyah');
  assert.ok(Array.isArray(merged.infaq) && merged.card && merged.fasting);
});

test('ui memegang state tampilan dengan nilai awal yang wajar', () => {
  assert.equal(ui.view, 'home');
  assert.match(ui.selectedDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(ui.calMonth, null);
  assert.equal(typeof flags.legacySnapshotPresent, 'boolean');
});
