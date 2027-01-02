import type { Locale } from './index.js';

const en = {
  weakEmpty: 'No weak words yet. Nice!',
  weakNone: 'No weak words yet.',
  weakTitle: 'Weak words (top {n})',
  weakColumns: '  P   Japanese         Indonesian                 Wrong   Right',
  weakHint: '/quiz --weak practices these words.',
  weakLoadFailed: 'Your weak words could not be loaded.',
  startQuiz: 'Start a quiz',
  practiceWeak: 'Practice weak words',
  misses: 'Misses: {n}',
  historyEmpty: 'No quiz sessions yet.',
  historyTitle: 'Session history (latest {n})',
  lessonShort: 'lesson',
  questions: 'questions',
  score: 'score',
  helpTitle: 'Commands',
  helpBack: 'Press Esc or type /clear to return to the dashboard.',
  helpSearch: 'Search help',
  helpNoMatch: 'No help topic matches “{q}”.',
};

const id: typeof en = {
  weakEmpty: 'Belum ada kata yang salah. Bagus!',
  weakNone: 'Belum ada kata yang salah.',
  weakTitle: 'Kata lemah (top {n})',
  weakColumns: '  P   Jepang           Indonesia                  Salah   Benar',
  weakHint: '/quiz --weak melatih kata-kata ini.',
  weakLoadFailed: 'Kata lemah tidak bisa dimuat.',
  startQuiz: 'Mulai kuis',
  practiceWeak: 'Latih kata lemah',
  misses: 'Salah: {n}',
  historyEmpty: 'Belum ada sesi quiz.',
  historyTitle: 'Riwayat sesi (terbaru {n})',
  lessonShort: 'pel.',
  questions: 'soal',
  score: 'skor',
  helpTitle: 'Daftar perintah',
  helpBack: 'Esc atau /clear untuk kembali ke dashboard.',
  helpSearch: 'Cari bantuan',
  helpNoMatch: 'Tidak ada topik bantuan untuk “{q}”.',
};

export const SCREEN_TEXT: Record<Locale, typeof en> = { id, en };
