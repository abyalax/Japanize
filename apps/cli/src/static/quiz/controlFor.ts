import type { QuizControls } from '../../lib/commands';
import { note, recordResult } from './recordQuiz';
import type { DriveState } from './types';

export function controlsFor(s: DriveState): QuizControls {
  const { run } = s;
  return {
    hint: () => run.hint(),
    skip: () => recordResult(s, run.skip()),
    stop: () => {
      s.stopped = true;
    },
    pause: () => {
      s.paused = true;
    },
    resume: () => {
      s.paused = false;
    },
    isQuizActive: () => !(run.finished || s.stopped),
    isPaused: () => s.paused,
  };
}

// ":perintah" = membuka command palette quiz (di layar interaktif: tekan "/" atau ":") lalu mengirim baris itu.
export async function runCommand(s: DriveState, position: number, text: string): Promise<void> {
  const body = text.slice(1).trim();
  const out = await s.env.dispatch(controlsFor(s), body);
  note(s, position, 'command', {
    input: body,
    logs: out.logs,
    error: out.error?.message ?? null,
  });
}
