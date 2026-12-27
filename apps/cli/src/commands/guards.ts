import { UsageError } from '../shared/lib/quiz.js';
import type { CliCtx } from './types.js';

export const outsideQuiz = (ctx: CliCtx): boolean => ctx.currentScreen !== 'quiz';
export const onlyInQuiz = (ctx: CliCtx): boolean => ctx.currentScreen === 'quiz';
export const onlyInBuild = (ctx: CliCtx): boolean => ctx.currentScreen === 'build';

/** Kontrol /build; melempar bila layar build tidak aktif atau soal sudah dijawab. */
export function requireBuild(ctx: CliCtx) {
  const controls = ctx.grammar?.current;
  if (ctx.currentScreen !== 'build' || !controls?.isActive()) {
    throw new UsageError('Perintah ini hanya bisa digunakan saat sesi /build sedang berjalan.');
  }
  return controls;
}

const QUIZ_ONLY_MSG = 'Perintah ini hanya bisa digunakan saat quiz sedang berjalan.';
const QUIZ_PAUSED_MSG = 'Quiz sedang di-pause. Gunakan /resume untuk melanjutkan.';

/** Pastikan quiz sedang berjalan; kecuali allowPaused, quiz yang di-pause juga ditolak. */
export function requireActiveQuiz(ctx: CliCtx, allowPaused = false): void {
  if (!ctx.quiz.current.isQuizActive()) throw new UsageError(QUIZ_ONLY_MSG);
  if (!allowPaused && ctx.quiz.current.isPaused()) throw new UsageError(QUIZ_PAUSED_MSG);
}
