import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardKey } from '@japanize/shared';
import {
  applyAnswer,
  audio,
  buildQuestions,
  lessonProgress,
  newWordStat,
  progressBar,
  QuizError,
  quizConfig,
  StatsStore,
  sfx,
  streakMilestone,
  tweenSteps,
  weeklySummary,
} from '../src/index.js';
import { fixtureCards } from './fixtures.js';

const HOUR = 60 * 60 * 1000;

// --- SRS terintegrasi ke statistik (P3.5) -------------------------------------------------

test('applyAnswer: interval tumbuh 1 -> 6 -> 15 saat kata terus dijawab benar', () => {
  const t0 = new Date('2026-01-01T00:00:00Z');
  let stat = applyAnswer(newWordStat('k'), 'correct', 0, t0);
  assert.equal(stat.intervalDays, 1);
  stat = applyAnswer(stat, 'correct', 0, t0);
  assert.equal(stat.intervalDays, 6);
  stat = applyAnswer(stat, 'correct', 0, t0);
  assert.equal(stat.intervalDays, 15);
  assert.equal(stat.reps, 3);
  assert.equal(stat.seen, 3);
});

test('applyAnswer: lapse mereset interval dan menjadwalkan ulang besok', () => {
  const t0 = new Date('2026-01-01T00:00:00Z');
  const grown = { ...newWordStat('k'), seen: 3, correct: 3, reps: 3, intervalDays: 15 };
  const after = applyAnswer(grown, 'wrong', 0, t0);
  assert.equal(after.reps, 0);
  assert.equal(after.intervalDays, 1);
  assert.equal(after.dueAt, new Date(t0.getTime() + 24 * HOUR).toISOString());
});

test('StatsStore.recordVerdict menandai baris kotor dan menyimpan jadwal', () => {
  const store = new StatsStore();
  store.recordVerdict('k', 'correct', 0, new Date('2026-01-01T00:00:00Z'));
  const [row] = store.drainDirty();
  assert.equal(row.cardKey, 'k');
  assert.notEqual(row.dueAt, null);
  assert.equal(store.drainDirty().length, 0);
});

test('StatsStore.dueCards: hanya kata yang sudah jatuh tempo, paling terlambat dulu', () => {
  const cards = fixtureCards();
  const key = (i: number) => cardKey(cards[i]);
  const store = new StatsStore();
  store.recordVerdict(key(0), 'wrong', 0, new Date('2026-01-01T00:00:00Z')); // due 2 Jan
  store.recordVerdict(key(1), 'wrong', 0, new Date('2025-12-01T00:00:00Z')); // due 2 Des, lebih lama
  store.recordVerdict(key(2), 'correct', 0, new Date()); // due besok, belum jatuh tempo
  const due = store.dueCards(cards, Number.POSITIVE_INFINITY, new Date('2026-12-18T00:00:00Z'));
  assert.deepEqual(
    due.map((c) => cardKey(c)),
    [key(1), key(0)],
  );
  assert.equal(store.dueCards(cards, 1, new Date('2026-12-18T00:00:00Z')).length, 1);
});

test('buildQuestions --due: hanya kata jatuh tempo; kombinasi dengan --weak ditolak', () => {
  const cards = fixtureCards();
  const store = new StatsStore();
  store.recordVerdict(cardKey(cards[0]), 'wrong', 0, new Date('2000-01-01T00:00:00Z'));
  store.recordVerdict(cardKey(cards[1]), 'correct', 0, new Date());
  const qs = buildQuestions(cards, quizConfig({ due: true, shuffle: false }), store);
  const keys = qs.flatMap((q) => q.cards.map((c) => cardKey(c)));
  assert.deepEqual(keys, [cardKey(cards[0])]);

  assert.throws(() => buildQuestions(cards, quizConfig({ due: true, weak: true }), store), QuizError);
  assert.throws(() => buildQuestions(cards, quizConfig({ due: true }), new StatsStore()), QuizError);
});

// --- Dashboard (P3.4) ---------------------------------------------------------------------

test('lessonProgress: per pelajaran, hitung kata, dimulai, dikuasai, dan akurasi', () => {
  const cards = fixtureCards();
  const first = cards[0];
  const stats = new Map([[cardKey(first), { ...newWordStat(cardKey(first)), seen: 4, correct: 4 }]]);
  const rows = lessonProgress(cards, (k) => stats.get(k));
  const row = rows.find((r) => r.lesson === first.lesson);
  assert.ok(row);
  assert.equal(row.started, 1);
  assert.equal(row.mastered, 1);
  assert.equal(row.answers, 4);
  assert.equal(row.accuracy, 100);
  assert.deepEqual(
    rows.map((r) => r.lesson),
    [...new Set(cards.map((c) => c.lesson))].sort((a, b) => a - b),
  );
});

test('weeklySummary: kelompok per hari lokal (zona WIB) dan abaikan jawaban di luar jendela', () => {
  const now = new Date('2026-12-18T05:00:00Z'); // 12:00 WIB, 18 Desember
  const answers = [
    { verdict: 'correct' as const, points: 1, answeredAt: '2026-12-17T20:00:00Z' }, // 03:00 WIB 18 Des
    { verdict: 'close' as const, points: 0.5, answeredAt: '2026-12-18T01:00:00Z' }, // 08:00 WIB 18 Des
    { verdict: 'wrong' as const, points: 0, answeredAt: '2026-12-01T00:00:00Z' }, // di luar 7 hari
  ];
  const wib = weeklySummary(answers, now, 7, -420);
  assert.equal(wib.days.length, 7);
  assert.equal(wib.days[6].date, '2026-12-18');
  assert.equal(wib.days[6].answers, 2);
  assert.equal(wib.answers, 2);
  assert.equal(wib.correct, 2);
  assert.equal(wib.points, 1.5);
  assert.equal(wib.activeDays, 1);

  const utc = weeklySummary(answers, now, 7, 0);
  assert.equal(utc.days[5].date, '2026-12-17');
  assert.equal(utc.days[5].answers, 1);
});

// --- Animasi progres (P3.3) ----------------------------------------------------------------

test('progressBar: lebar tetap dan ratio di-clamp', () => {
  assert.equal(progressBar(0.5, 4), '██░░');
  assert.equal(progressBar(-1, 4), '░░░░');
  assert.equal(progressBar(2, 4), '████');
  assert.equal(progressBar(Number.NaN, 3), '░░░');
});

test('tweenSteps: monoton naik dan langkah terakhir tepat tujuan', () => {
  const steps = tweenSteps(0, 10, 5);
  assert.equal(steps.length, 5);
  assert.equal(steps[4], 10);
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] >= steps[i - 1]);
  assert.deepEqual(tweenSteps(3, 7, 0), [7]);
});

test('streakMilestone: hanya tonggak yang memicu animasi', () => {
  assert.equal(streakMilestone(5), 5);
  assert.equal(streakMilestone(4), null);
});

// --- Efek suara (P3.2) ---------------------------------------------------------------------

test('sfx.synthesize: amplitudo dibatasi dan panjang sesuai durasi', () => {
  const samples = sfx.synthesize('navigate');
  assert.equal(samples.length, Math.round((35 * sfx.SAMPLE_RATE) / 1000));
  for (const s of samples) assert.ok(Math.abs(s) <= 0.3 + 1e-9);
  assert.ok(sfx.synthesize('correct').length > sfx.synthesize('navigate').length);
});

test('sfx.encodeWav: header RIFF/WAVE valid dan ukuran data benar', () => {
  const samples = new Float32Array([0, 0.5, -0.5, 1, -1]);
  const wav = sfx.encodeWav(samples, 8000);
  const view = new DataView(wav.buffer);
  const text = (at: number, n: number) => String.fromCharCode(...wav.slice(at, at + n));
  assert.equal(text(0, 4), 'RIFF');
  assert.equal(text(8, 4), 'WAVE');
  assert.equal(text(36, 4), 'data');
  assert.equal(view.getUint32(40, true), samples.length * 2);
  assert.equal(view.getUint32(24, true), 8000);
  assert.equal(wav.length, 44 + samples.length * 2);
  assert.equal(view.getInt16(44 + 2 * 2, true), -16384); // sampel ke-2 = -0.5
  assert.equal(view.getInt16(44 + 2 * 3, true), 32767); // sampel ke-3 = 1
});

// --- Pelafalan (P3.1) ----------------------------------------------------------------------

test('audio: nama berkas rekaman dari teks Jepang, tanpa spasi dan karakter terlarang', () => {
  assert.equal(audio.safeFileStem('わた し/a:b'), 'わたし_a_b');
  assert.deepEqual(audio.recordedFileNames('わたし').slice(0, 2), ['わたし.mp3', 'わたし.wav']);
});

test('audio.ttsCandidates: teks hanya di env pada Windows (tidak masuk baris perintah)', () => {
  const text = 'こんにちは';
  const [win] = audio.ttsCandidates('win32', text, 'C:\\out.wav');
  assert.equal(win.env?.JAPANIZE_TTS_TEXT, text);
  assert.ok(win.args.every((a) => !a.includes(text)));

  const mac = audio.ttsCandidates('darwin', text, '/tmp/x.aiff');
  assert.deepEqual(mac[0].args.slice(0, 2), ['-v', 'Kyoko']);
  assert.deepEqual(
    audio.ttsCandidates('linux', text, '/tmp/x.wav').map((c) => c.cmd),
    ['espeak-ng', 'espeak'],
  );
  assert.deepEqual(audio.ttsCandidates('other', text, '/tmp/x.wav'), []);
});

test('audio.playCandidates: aplay hanya untuk WAV; mp3 tidak mencoba aplay', () => {
  const wav = audio.playCandidates('linux', '/a/b.wav').map((c) => c.cmd);
  const mp3 = audio.playCandidates('linux', '/a/b.mp3').map((c) => c.cmd);
  assert.ok(wav.includes('aplay'));
  assert.ok(!mp3.includes('aplay'));
  assert.equal(audio.playCandidates('darwin', '/a.mp3')[0].cmd, 'afplay');
});

test('audio: hash cache stabil dan ekstensi mengikuti platform', () => {
  assert.equal(audio.stableHash('わたし'), audio.stableHash('わたし'));
  assert.notEqual(audio.stableHash('わたし'), audio.stableHash('あなた'));
  assert.match(audio.ttsCacheName('わたし', 'darwin'), /^[0-9a-f]{8}\.aiff$/);
  assert.match(audio.ttsCacheName('わたし', 'linux'), /^[0-9a-f]{8}\.wav$/);
  assert.equal(audio.toPlatform('freebsd'), 'other');
});
