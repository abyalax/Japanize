import { CommandUsageError, UnknownCommandError } from '@japanize/shared';
import type { StepError } from '../types';

const BUG_ERRORS = [TypeError, ReferenceError, RangeError, SyntaxError];

export function classifyError(err: unknown): StepError {
  if (err instanceof UnknownCommandError) return { kind: 'unknown-command', message: err.message, hint: err.hint };
  if (err instanceof CommandUsageError) {
    const hint = err.subcommands.length > 0 ? `Subperintah: ${err.subcommands.join(', ')}` : undefined;
    return { kind: 'usage', message: err.message, ...(hint ? { hint } : {}) };
  }
  const error = err instanceof Error ? err : new Error(String(err));
  if (BUG_ERRORS.some((c) => error instanceof c)) return { kind: 'internal', message: error.message, stack: error.stack };
  // UsageError, QuizError, DataError, CardError, ImportError, dan Error biasa dari parser argumen
  // (mis. pola tidak ditemukan) semuanya pesan berbahasa Indonesia yang ditujukan ke pengguna.
  return { kind: 'usage', message: error.message };
}
