import test from 'node:test';
import assert from 'node:assert/strict';
import { keyOf, keyPlus, dateDiff, fmtDMY, parseDMY, dateFromKey } from '../src/util/date.js';
import { esc } from '../src/util/html.js';

test('keyOf dan dateFromKey saling berbalik', () => {
  assert.equal(keyOf(dateFromKey('2027-02-08')), '2027-02-08');
});
test('keyPlus melewati pergantian bulan dan tahun', () => {
  assert.equal(keyPlus('2026-12-31', 1), '2027-01-01');
  assert.equal(keyPlus('2027-03-01', -1), '2027-02-28');
});
test('dateDiff menghitung selisih hari', () => {
  assert.equal(dateDiff('2027-02-08', '2027-03-09'), 29);
  assert.equal(dateDiff('2027-02-08', '2027-02-01'), -7);
});
test('fmtDMY memakai tanggal/bulan/tahun tanpa nol di depan', () => {
  assert.equal(fmtDMY('2027-02-20'), '20/2/2027');
});
test('parseDMY menerima berbagai pemisah dan menolak tanggal tidak valid', () => {
  assert.equal(parseDMY('20/2/2027'), '2027-02-20');
  assert.equal(parseDMY('20.02.27'), '2027-02-20');
  assert.equal(parseDMY('31/2/2027'), null);
  assert.equal(parseDMY('abc'), null);
});
test('esc menetralkan karakter HTML', () => {
  assert.equal(esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});
