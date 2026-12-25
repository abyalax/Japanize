import type { Question, QuizConfig, Rng } from '@japanize/core';
import type { ProgressState } from '@japanize/hooks';
import type { Theme } from '@japanize/shared';
import type React from 'react';
import type { AppContext } from '../lib/db';
import type { GrammarParams } from '../lib/grammar';
import type { LearnApi } from '../onboarding/host';

export type GrammarScreen = 'patterns' | 'build' | 'translate' | 'gstats' | 'pola';
export type Screen =
  | 'dashboard'
  | 'help'
  | 'quiz'
  | 'words'
  | 'sentences'
  | 'kana'
  | 'kanaquiz'
  | 'kanji'
  | 'grammar'
  | 'review'
  | 'stats'
  | 'settings'
  | 'weak'
  | 'history'
  | 'learn'
  | 'search'
  | GrammarScreen;

export interface LastQuiz {
  /** soal yang salah/dilewati pada quiz terakhir */
  wrong: Question[];
  config: QuizConfig;
}

export interface QuizControls {
  /** minta hint untuk soal aktif; null bila tidak ada quiz atau hint dimatikan */
  hint: () => string | null;
  /** lewati soal aktif */
  skip: () => void;
  /** hentikan quiz (selesai dini) */
  stop: () => void;
  /** pause quiz (bekukan timer dan state) */
  pause: () => void;
  /** resume (lanjutkan setelah pause) */
  resume: () => void;
  /** cek apakah quiz sedang aktif */
  isQuizActive: () => boolean;
  /** cek apakah quiz sedang di-pause */
  isPaused: () => boolean;
}

export interface GrammarControls {
  /** true bila layar /build sedang menampilkan soal yang belum dijawab */
  isActive: () => boolean;
  hint: () => void;
  skip: () => void;
  undo: () => void;
  clear: () => void;
}

export interface CliCtx {
  app: AppContext;
  progress: ProgressState;
  log: (message: string) => void;
  setScreen: (screen: Screen) => void;
  /** buka layar Grammar Engine; tiap panggilan memulai sesi baru */
  openGrammar: (screen: GrammarScreen, params?: GrammarParams) => void;
  exit: () => void;
  /** buka layar quiz dengan soal yang sudah disusun */
  startQuiz: (config: QuizConfig, questions: Question[]) => void;
  lastQuiz: () => LastQuiz | null;
  /** buka layar daftar kata; null = ringkasan semua pelajaran */
  showWords: (lesson: number | null) => void;
  showStats: () => void;
  /** dipanggil setelah isi tabel cards berubah (/add, /edit, /rm) */
  cardsChanged: () => void;
  /** buka layar pengaturan */
  showSettings: () => void;
  /** buka layar kata lemah */
  showWeak: (limit?: number) => void;
  /** buka layar riwayat sesi */
  showHistory: (limit?: number) => void;
  /** muat ulang data kosakata dari disk; `dir` (opsional) = folder baru */
  reloadDeck: (dir?: string) => void;
  /** sumber acak untuk menyusun soal; kosong = Math.random */
  rng?: Rng;
  /** kontrol quiz yang sedang berjalan */
  quiz: React.MutableRefObject<QuizControls>;
  /** kontrol sesi /build */
  grammar?: React.MutableRefObject<GrammarControls>;
  /** modul onboarding: engine + permintaan layar (/learn, /path, /welcome, /level) */
  learn: LearnApi;
  /** screen saat ini */
  currentScreen: Screen;
  /** ganti tema TUI */
  setTheme: (theme: Theme) => void;
}
