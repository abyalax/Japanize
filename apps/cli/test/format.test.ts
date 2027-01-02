import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Question, Result } from '@japanize/core';
import type { Verdict } from '@japanize/shared';
import { accuracyVerdict, describeFeedback, fmtDateTime, fmtNumber, fmtSeconds } from '../src/shared/lib/format';

const question = (shown: string[]): Question =>
  ({ cards: [], direction: 'meaning-ja', locale: 'id', prompt: 'guru', answers: shown, shown, choices: [] }) as Question;

const result = (verdict: Verdict, over: Partial<Result> = {}): Result => ({
  question: question(['せんせい', 'きょうし']),
  verdict,
  given: '',
  interpreted: '',
  seconds: 1,
  hints: 0,
  points: 1,
  answeredAt: '2026-12-16T00:00:00.000Z',
  ...over,
});

test('fmtNumber meniru {:g}', () => {
  assert.equal(fmtNumber(1.75), '1.75');
  assert.equal(fmtNumber(2), '2');
  assert.equal(fmtNumber(0.1 + 0.2), '0.3');
  assert.equal(fmtNumber(0), '0');
});

test('fmtSeconds', () => {
  assert.equal(fmtSeconds(0), '0s');
  assert.equal(fmtSeconds(59.4), '59s');
  assert.equal(fmtSeconds(61), '1m 01s');
  assert.equal(fmtSeconds(125.6), '2m 06s');
});

test('accuracyVerdict per ambang', () => {
  assert.equal(accuracyVerdict(95), 'Luar biasa!');
  assert.match(accuracyVerdict(70), /^Bagus/);
  assert.match(accuracyVerdict(50), /^Lumayan/);
  assert.match(accuracyVerdict(10), /^Tetap semangat/);
});

test('feedback benar: hint & streak', () => {
  const plain = describeFeedback(result('correct'), 1);
  assert.deepEqual([plain.tone, plain.label], ['ok', '✓ Benar']);
  assert.equal(plain.detail, '  せんせい / きょうし');
  const rich = describeFeedback(result('correct', { hints: 1, points: 0.75 }), 3);
  assert.equal(rich.detail, '  せんせい / きょうし  (hint ×1, +0.75)  streak ×3');
});

test('feedback hampir benar dan dilewati', () => {
  const close = describeFeedback(result('close', { given: 'dosn' }));
  assert.equal(close.tone, 'warn');
  assert.equal(close.detail, '  jawabanmu “dosn”, tulisan yang benar: せんせい / きょうし');
  assert.equal(describeFeedback(result('skipped')).detail, '  jawaban: せんせい / きょうし');
});

test('feedback salah: interpretasi romaji hanya bila berbeda dari ketikan', () => {
  const romaji = describeFeedback(result('wrong', { given: 'gakusei', interpreted: 'がくせい' }));
  assert.equal(romaji.tone, 'err');
  assert.equal(romaji.detail, '  jawabanmu: gakusei → がくせい  ·  benar: せんせい / きょうし');
  const same = describeFeedback(result('wrong', { given: 'がくせい', interpreted: 'がくせい' }));
  assert.equal(same.detail, '  jawabanmu: がくせい  ·  benar: せんせい / きょうし');
  const empty = describeFeedback(result('wrong'));
  assert.equal(empty.detail, '  benar: せんせい / きょうし');
});

test('fmtDateTime: bentuk YYYY-MM-DD HH:mm; teks tak valid dikembalikan apa adanya', () => {
  assert.match(fmtDateTime('2026-12-16T01:02:03.000Z'), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.equal(fmtDateTime('bukan tanggal'), 'bukan tanggal');
});
