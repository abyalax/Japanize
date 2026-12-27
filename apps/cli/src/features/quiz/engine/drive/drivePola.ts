import type { Rng } from '@japanize/core';
import { buildPolaSession, judgePola, loadPolaBank, type PolaExercise, type PolaGrade } from '../../../../shared/lib/pola';
import { concrete } from '../../../../static/quiz/drive';
import type { JsonObject } from '../../../../static/types';
import type { DriveInput, DriveOutput } from '../types';

const SKIP = new Set(['', 's', 'skip', '/skip']);

export interface PolaDriveParams {
  polaId?: number;
  count?: number;
  lesson?: number;
}

/**
 * Sesi /kalimat untuk runner statis. Jawaban eksplisit dinilai apa adanya (romaji diterima, sama seperti
 * layar interaktif); `--auto` mengisi jawaban kunci (correct), salah (wrong/close) atau lewati (skip).
 * Tanpa jawaban sama sekali ini preview: soal ditampilkan, tidak ada yang dinilai.
 */
export function drivePola(dataDir: string | null, params: PolaDriveParams, input: DriveInput, rng: Rng): DriveOutput {
  const session = buildPolaSession(loadPolaBank(dataDir), { ...params, rng });
  const queue = [...input.answers];
  const noInput = input.answers.length === 0 && !input.auto;
  const exercises: PolaExercise[] = [];
  const grades: PolaGrade[] = [];
  const items: JsonObject[] = [];
  let incomplete = false;

  for (const [i, ex] of session.exercises.entries()) {
    let given = queue.shift();
    if (given === undefined && input.auto) {
      const auto = concrete(input.auto, i);
      given = auto === 'correct' ? ex.sentence.sentence : auto === 'skip' ? '' : 'zzzz';
    }
    const base = { position: i + 1, pola: ex.sentence.polaId, prompt: ex.prompt, accepted: ex.accepted };
    if (given === undefined) {
      incomplete = true;
      items.push({ ...base, state: 'unanswered' });
      continue;
    }
    const grade: PolaGrade = SKIP.has(given.trim().toLowerCase())
      ? { verdict: 'skipped', given: '', expected: ex.sentence.sentence, message: 'Dilewati.' }
      : judgePola(ex, given);
    exercises.push(ex);
    grades.push(grade);
    items.push({ ...base, state: 'graded', given: grade.given, verdict: grade.verdict, expected: grade.expected });
  }

  const correct = grades.filter((g) => g.verdict === 'correct').length;
  const status = session.exercises.length === 0 ? 'empty' : !incomplete ? 'finished' : noInput ? 'preview' : 'incomplete';
  const logs = queue.length > 0 ? [`${queue.length} jawaban tidak terpakai (soal sudah habis).`] : [];
  return {
    logs,
    session: {
      kind: 'pola',
      status,
      total: session.exercises.length,
      answered: grades.length,
      skipped: session.skipped,
      items,
      summary: { total: grades.length, correct, accuracy: grades.length > 0 ? Math.round((correct / grades.length) * 100) : 0 },
      unusedAnswers: [...queue],
    },
    unit: { kind: 'sentences', exercises, grades },
  };
}
