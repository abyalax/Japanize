import type { GrammarControls, QuizControls } from './types.js';

/** Kontrol quiz saat TIDAK ada quiz aktif: /hint /skip dsb. akan menolak dengan pesan resmi mereka. */
export const INACTIVE_QUIZ: QuizControls = {
  hint: () => null,
  skip: () => {},
  stop: () => {},
  pause: () => {},
  resume: () => {},
  isQuizActive: () => false,
  isPaused: () => false,
};

/** Kontrol /build saat layar grammar tidak menampilkan soal. Layar aktif menimpa `ref.current`, bukan isinya. */
export const INACTIVE_GRAMMAR: GrammarControls = {
  isActive: () => false,
  hint: () => {},
  skip: () => {},
  undo: () => {},
  clear: () => {},
};
