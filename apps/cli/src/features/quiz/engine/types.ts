import type { Question, QuizConfig, QuizRun, Rng } from '@japanize/core';
import type { DB } from '@japanize/database';
import type { GrammarAttempt } from '@japanize/grammar';
import type { ProgressState } from '@japanize/hooks';
import type { QuizControls } from '../../../commands';
import type { PolaExercise, PolaGrade } from '../../../shared/lib/pola';
import type { AutoMode, StepError } from '../../../static/types';
import type { effectiveMode } from './quizMode';

export type Mode = ReturnType<typeof effectiveMode>;
export type Status = 'finished' | 'stopped' | 'preview' | 'incomplete';

/** Mutable state for one quiz run, shared by the helpers below. */
export interface DriveState {
  readonly env: DriveEnv;
  readonly config: QuizConfig;
  readonly questions: readonly Question[];
  readonly input: DriveInput;
  readonly run: QuizRun;
  readonly queue: string[];
  readonly events: Record<string, unknown>[];
  readonly results: Record<string, unknown>[];
  stopped: boolean;
  revealed: boolean;
  paused: boolean;
}

export interface DriveEnv {
  db: DB;
  progress: ProgressState;
  now: () => Date;
  rng: Rng;
  /** jalankan baris lewat registry seperti command palette layar Quiz (aksi `:perintah`) */
  dispatch: (controls: QuizControls, line: string) => Promise<{ logs: string[]; error: StepError | null }>;
}

export interface DriveInput {
  answers: readonly string[];
  auto?: AutoMode;
}

/** Data mentah sesi (bukan JSON) untuk memetakan hasil ke unit belajar onboarding. */
export type DriveUnit =
  | { kind: 'quiz'; run: QuizRun }
  | { kind: 'grammar'; attempts: readonly GrammarAttempt[] }
  | { kind: 'sentences'; exercises: readonly PolaExercise[]; grades: readonly PolaGrade[] };

export interface DriveOutput {
  session: Record<string, unknown>;
  logs: string[];
  /** terisi oleh driver sesi latihan; kosong untuk preview */
  unit?: DriveUnit;
}

export type Concrete = Exclude<AutoMode, 'cycle'>;
