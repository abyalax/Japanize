import type { Locale } from './index.js';

const en = {
  sessionComplete: 'Session Complete',
  wellPracticed: 'Well practiced.',
  summaryIntro: 'Here is your summary for this study session.',
  score: 'Score',
  accuracy: 'Accuracy',
  bestStreak: 'Best Streak',
  itemsToReview: 'Items to Review',
  yourAnswer: 'Your answer: {answer}',
  skipped: 'Skipped',
  notRemembered: 'Not remembered',
  sessionNotSaved: 'This session could not be saved.',
  practiceAgain: 'Practice Again',
  retryMissed: 'Retry Missed',
  returnHome: 'Return Home',
  skip: 'Skip',
  showAnswer: 'Show answer',
  answer: 'Answer',
  iForgot: 'I forgot',
  iKnewIt: 'I knew it',
};

export type QuizText = typeof en;

const id: QuizText = {
  sessionComplete: 'Sesi Selesai',
  wellPracticed: 'Kerja bagus.',
  summaryIntro: 'Ini ringkasan sesi belajarmu.',
  score: 'Skor',
  accuracy: 'Akurasi',
  bestStreak: 'Beruntun terbaik',
  itemsToReview: 'Yang perlu diulang',
  yourAnswer: 'Jawabanmu: {answer}',
  skipped: 'Dilewati',
  notRemembered: 'Belum diingat',
  sessionNotSaved: 'Sesi ini tidak bisa disimpan.',
  practiceAgain: 'Latihan lagi',
  retryMissed: 'Ulangi yang salah',
  returnHome: 'Kembali ke beranda',
  skip: 'Lewati',
  showAnswer: 'Lihat jawaban',
  answer: 'Jawaban',
  iForgot: 'Lupa',
  iKnewIt: 'Sudah ingat',
};

export const QUIZ_TEXT: Record<Locale, QuizText> = { id, en };
