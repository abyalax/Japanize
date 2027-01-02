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

const listeningEn = {
  intro: 'Choose your audio folder. It is saved in this browser, so you only do this once.',
  folder: 'Audio folder',
  files: 'Or single files',
  noTracks: 'No track named like minna_shokyu_1_001.mp3 was found.',
  notSaved: 'Not enough browser storage. These files work until you reload.',
  remove: 'Remove saved audio',
  notFound: 'File not found',
  notPlayable: 'This file could not be played',
  failed: 'Something went wrong.',
  previous: 'Previous',
  stop: 'Stop',
  next: 'Next',
  showTranscript: 'Show transcript',
  hideTranscript: 'Hide transcript',
  noTranscript: 'No transcript for this track.',
  lesson: 'Lesson',
  noLesson: 'No lesson',
  all: 'All',
  speed: 'Speed',
  repeat: 'Repeat',
  repeatOff: 'off',
  repeatOne: 'one',
  repeatAll: 'all',
  tracksHeard: 'tracks heard',
  playing: 'Playing',
};

const listeningId: typeof listeningEn = {
  intro: 'Pilih folder audio. Folder disimpan di browser ini, jadi cukup sekali.',
  folder: 'Folder audio',
  files: 'Atau berkas satuan',
  noTracks: 'Tidak ada trek bernama seperti minna_shokyu_1_001.mp3.',
  notSaved: 'Penyimpanan browser tidak cukup. Berkas ini bisa dipakai sampai halaman dimuat ulang.',
  remove: 'Hapus audio tersimpan',
  notFound: 'Berkas tidak ditemukan',
  notPlayable: 'Berkas ini tidak bisa diputar',
  failed: 'Terjadi kesalahan.',
  previous: 'Sebelumnya',
  stop: 'Stop',
  next: 'Berikutnya',
  showTranscript: 'Tampilkan transkrip',
  hideTranscript: 'Sembunyikan transkrip',
  noTranscript: 'Trek ini belum punya transkrip.',
  lesson: 'Pelajaran',
  noLesson: 'Tanpa pelajaran',
  all: 'Semua',
  speed: 'Kecepatan',
  repeat: 'Ulangi',
  repeatOff: 'mati',
  repeatOne: 'satu',
  repeatAll: 'semua',
  tracksHeard: 'trek didengar',
  playing: 'Diputar',
};

export const LISTENING_TEXT: Record<Locale, typeof listeningEn> = { id: listeningId, en: listeningEn };
