import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Question, quizConfig, seededRng } from '@japanize/core';
import { DEFAULT_SETTINGS } from '@japanize/shared';
import { parseQuizArgs, retryQuestions, UsageError } from '../src/shared/lib/quiz';

const AVAILABLE = [1, 2, 3, 4];
const parse = (args: string[], settings = DEFAULT_SETTINGS) => parseQuizArgs(args, settings, AVAILABLE);

test('tanpa argumen memakai pengaturan aktif', () => {
  assert.deepEqual(parse([]), quizConfig({ locale: DEFAULT_SETTINGS.locale }));
  const custom = { ...DEFAULT_SETTINGS, direction: 'ja-meaning' as const, mode: 'choice' as const, count: 7, choices: 5 };
  const cfg = parse([], custom);
  assert.deepEqual([cfg.direction, cfg.mode, cfg.count, cfg.choices], ['ja-meaning', 'choice', 7, 5]);
});

test('spec posisional dan -l mengatur pelajaran; -l menang atas spec', () => {
  assert.deepEqual(parse(['1-2']).lessons, [1, 2]);
  assert.deepEqual(parse(['-l', '3,4']).lessons, [3, 4]);
  assert.deepEqual(parse(['1', '-l', '4']).lessons, [4]);
  assert.equal(parse(['all']).lessons, null);
});

test('opsi nilai: arah, mode, jumlah (bentuk --opsi=nilai)', () => {
  const cfg = parse(['-d', 'ja-meaning', '-m', 'pg', '-n', '10']);
  assert.deepEqual([cfg.direction, cfg.mode, cfg.count], ['ja-meaning', 'choice', 10]);
  const eq = parse(['--direction=campur', '--mode=kartu', '--count=all'], { ...DEFAULT_SETTINGS, count: 5 });
  assert.deepEqual([eq.direction, eq.mode, eq.count], ['mixed', 'flash', 0]);
});

test('flag boolean dan --weak', () => {
  const cfg = parse(['--weak', '--no-shuffle', '--no-typo', '--no-hints']);
  assert.deepEqual([cfg.weak, cfg.shuffle, cfg.typo, cfg.hints], [true, false, false, false]);
  const on = parse(['--shuffle', '--typo', '--hints'], { ...DEFAULT_SETTINGS, shuffle: false, typo: false, hints: false });
  assert.deepEqual([on.weak, on.shuffle, on.typo, on.hints], [false, true, true, true]);
});

test('argumen salah memberi pesan berbahasa Indonesia', () => {
  assert.throws(() => parse(['-n', '-3']), /negatif/);
  assert.throws(() => parse(['-n', 'abc']), /angka bulat/);
  assert.throws(() => parse(['-n']), /membutuhkan nilai/);
  assert.throws(() => parse(['--foo']), UsageError);
  assert.throws(() => parse(['1', '2']), /berlebih/);
  assert.throws(() => parse(['-d', 'xx']), /Arah tidak valid/);
  assert.throws(() => parse(['-d', 'jepang-indonesia']), /Arah tidak valid/, 'alias nama bahasa tidak diterima');
  assert.throws(() => parse(['-d', 'id-ja']), /Arah tidak valid/, 'nilai lama tidak diterima');
  assert.throws(() => parse(['-m', 'zzz']), /Mode tidak valid/);
  assert.throws(() => parse(['9']), /tidak tersedia/);
  assert.throws(() => parse(['abc']), /Format pelajaran/);
});

test('retryQuestions mengacak hanya bila shuffle aktif', () => {
  const qs = Array.from({ length: 8 }, (_, i) => ({ prompt: String(i) }) as unknown as Question);
  assert.deepEqual(retryQuestions(qs, quizConfig({ shuffle: false })), qs);
  const mixed = retryQuestions(qs, quizConfig({ shuffle: true }), seededRng(4));
  assert.equal(mixed.length, qs.length);
  assert.notDeepEqual(mixed, qs);
  assert.deepEqual(
    [...mixed].sort((a, b) => a.prompt.localeCompare(b.prompt)),
    qs,
  );
  assert.equal(qs[0].prompt, '0'); // input tidak diubah
});
