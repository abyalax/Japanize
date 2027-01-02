import type { Locale } from './index.js';

/** Teks web yang masih tersebar di komponen (tombol, judul, label bantu). */
const en = {
  itemsDue: 'items due',
  sessionComplete: 'Session complete',
  practiceAgain: 'Practice Again',
  patternsToReview: 'Patterns to review',
  noActivity: 'No study activity yet. Your activity appears after a quiz.',
  last12Months: 'Last 12 months',
  pieces: 'Pieces',
  undoFirst: 'Undo or clear first.',
  practiceKana: 'Practice kana',
  practiceKanji: 'Practice kanji',
  startReview: 'Start review',
  practiceWeak: 'Practice weak words',
  yourProgress: 'Your progress',
  buildSentences: 'Build sentences',
  practiceSentences: 'Practice sentences',
  continue: 'Continue',
  calmPractice: 'Calm Japanese Practice',
};

export type WebText = typeof en;

const id: WebText = {
  itemsDue: 'jatuh tempo',
  sessionComplete: 'Sesi selesai',
  practiceAgain: 'Latihan lagi',
  patternsToReview: 'Pola untuk diulang',
  noActivity: 'Belum ada aktivitas belajar. Aktivitasmu muncul setelah kuis.',
  last12Months: '12 bulan terakhir',
  pieces: 'Potongan',
  undoFirst: 'Batalkan atau kosongkan dulu.',
  practiceKana: 'Latihan kana',
  practiceKanji: 'Latihan kanji',
  startReview: 'Mulai ulasan',
  practiceWeak: 'Latihan kata lemah',
  yourProgress: 'Progresmu',
  buildSentences: 'Susun kalimat',
  practiceSentences: 'Latihan kalimat',
  continue: 'Lanjut',
  calmPractice: 'Latihan bahasa Jepang yang tenang',
};

export const WEB_TEXT: Record<Locale, WebText> = { id, en };
