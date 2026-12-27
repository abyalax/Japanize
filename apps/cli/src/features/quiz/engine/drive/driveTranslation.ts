import * as grammar from '@japanize/grammar';
import type { GrammarPattern } from '@japanize/shared';
import { type GrammarParams, japaneseCanon, persistAttempt } from '../../../../shared/lib/grammar';
import { attemptJson, concrete, grammarSummary } from '../../../../static/quiz/drive';
import type { JsonObject } from '../../../../static/types';
import type { DriveEnv, DriveInput, DriveOutput } from '../types';

function closeTranslation(
  ex: grammar.TranslationExercise,
  canon: grammar.Canon | undefined,
  pattern: GrammarPattern | undefined,
): string | null {
  const base = ex.accepted[0] ?? '';
  for (let i = base.length - 1; i >= 0; i--) {
    const candidate = base.slice(0, i) + base.slice(i + 1);
    if (candidate && grammar.judgeTranslation(ex, candidate, { canon, pattern }).verdict === 'close') return candidate;
  }
  return null;
}

export function driveTranslation(
  env: DriveEnv,
  patterns: GrammarPattern[],
  params: GrammarParams,
  input: DriveInput,
): DriveOutput {
  const direction = params.direction ?? 'id-ja';
  const examples = grammar.pickExamples(patterns, { patternId: params.patternId, count: params.count, rng: env.rng });
  const exercises = examples.map((e) => grammar.createTranslationExercise(e, direction));
  const canon = direction === 'id-ja' ? japaneseCanon() : undefined;
  const kind = direction === 'id-ja' ? 'translate-id-ja' : 'translate-ja-id';
  const queue = [...input.answers];
  const attempts: grammar.GrammarAttempt[] = [];
  const items: JsonObject[] = [];
  const logs: string[] = [];
  let incomplete = false;
  const noInput = input.answers.length === 0 && !input.auto;

  for (const [i, ex] of exercises.entries()) {
    const pattern = grammar.findPattern(patterns, ex.example.patternId);
    let given = queue.shift();
    if (given === undefined && input.auto) {
      const auto = concrete(input.auto, i);
      given =
        auto === 'correct'
          ? (ex.accepted[0] ?? '')
          : auto === 'skip'
            ? ''
            : auto === 'close'
              ? (closeTranslation(ex, canon, pattern) ?? 'zzzz')
              : 'zzzz';
    }
    if (given === undefined) {
      incomplete = true;
      items.push({
        position: i + 1,
        state: 'unanswered',
        patternId: ex.example.patternId,
        prompt: ex.prompt,
        accepted: ex.accepted,
      });
      break;
    }
    // Enter kosong = lewati (judgeTranslation mengembalikan skippedGrade)
    const grade = grammar.judgeTranslation(ex, given, { canon, pattern });
    const attempt: grammar.GrammarAttempt = {
      example: ex.example,
      patternId: ex.example.patternId,
      exercise: kind,
      grade,
      at: env.now().toISOString(),
    };
    attempts.push(attempt);
    persistAttempt(env.db, attempt);
    items.push({
      position: i + 1,
      state: 'graded',
      patternId: ex.example.patternId,
      patternTitle: pattern?.title ?? null,
      prompt: ex.prompt,
      accepted: ex.accepted,
      given,
      grade: { ...grade },
      at: attempt.at,
    });
  }
  if (incomplete && !noInput)
    logs.push(
      `Peringatan: sesi berhenti di soal ${attempts.length + 1}/${exercises.length} karena jawaban habis (tambah --answer atau --auto).`,
    );

  return {
    logs,
    session: {
      kind: 'translate',
      direction,
      status: exercises.length === 0 ? 'empty' : !incomplete ? 'finished' : noInput ? 'preview' : 'incomplete',
      patternId: params.patternId ?? null,
      total: exercises.length,
      answered: attempts.length,
      items,
      summary: grammarSummary(attempts, patterns),
      attempts: attempts.map(attemptJson),
      unusedAnswers: [...queue],
    },
    unit: { kind: 'grammar', attempts },
  };
}
