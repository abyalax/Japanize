import * as grammar from '@japanize/grammar';
import type { GrammarPattern } from '@japanize/shared';
import { type GrammarParams, japaneseCanon, persistAttempt } from '../../../../shared/lib/grammar';
import { attemptJson, concrete, grammarSummary } from '../../../../static/quiz/drive';
import type { JsonObject } from '../../../../static/types';
import type { Concrete, DriveEnv, DriveInput, DriveOutput } from '../types';

const UNDO = new Set(['u', 'undo', 'backspace']);
const CLEAR = new Set(['c', 'clear']);
const HINT = new Set(['h', 'hint']);
const SKIP = new Set(['s', 'skip', '/skip']);
const SUBMIT = new Set(['enter', 'submit', 'ok']);

type Exercise = ReturnType<typeof grammar.createBuilderExercise>;
type Pattern = ReturnType<typeof grammar.findPattern>;
type Canon = ReturnType<typeof japaneseCanon>;

/** Shared state for one builder session. */
interface BuildState {
  readonly env: DriveEnv;
  readonly patterns: GrammarPattern[];
  readonly params: GrammarParams;
  readonly input: DriveInput;
  readonly exercises: Exercise[];
  readonly canon: Canon;
  readonly queue: string[];
  readonly attempts: grammar.GrammarAttempt[];
  readonly items: JsonObject[];
  readonly logs: string[];
  readonly noInput: boolean;
  incomplete: boolean;
}

/** State for one exercise while its input tokens are applied. */
interface ExerciseRun {
  readonly ex: Exercise;
  readonly pattern: Pattern;
  readonly arrangement: number[];
  readonly events: JsonObject[];
  attempt: grammar.GrammarAttempt | null;
}

function permutationCandidates(tokens: readonly string[], kind: Concrete): string[][] {
  const swaps: string[][] = [];
  for (let i = 0; i + 1 < tokens.length; i++) {
    const t = [...tokens];
    [t[i], t[i + 1]] = [t[i + 1], t[i]];
    swaps.push(t);
  }
  const reversed = [...tokens].reverse();
  const rotations = tokens.slice(1).map((_, i) => [...tokens.slice(i + 1), ...tokens.slice(0, i + 1)]);
  if (kind === 'correct') return [[...tokens]];
  if (kind === 'close') return [...swaps, reversed, ...rotations];
  return [reversed, ...rotations, ...swaps];
}

/** Ubah urutan token (teks) menjadi nomor potongan (1-based) pada soal; null bila tidak bisa dipetakan. */
function toPieceNumbers(ex: grammar.BuilderExercise, order: readonly string[]): number[] | null {
  const used = new Set<number>();
  const numbers: number[] = [];
  for (const text of order) {
    const index = ex.pieces.findIndex((p, i) => p.text === text && !used.has(i));
    if (index < 0) return null;
    used.add(index);
    numbers.push(index + 1);
  }
  return numbers;
}

function autoBuilderActions(
  ex: grammar.BuilderExercise,
  kind: Concrete,
  pattern: GrammarPattern | undefined,
  canon: grammar.Canon | undefined,
): string {
  if (kind === 'skip') return 's';
  const want = kind === 'correct' ? 'correct' : kind === 'close' ? 'close' : 'wrong';
  const candidates = permutationCandidates(ex.example.tokens, kind);
  let fallback: number[] | null = null;
  for (const order of candidates) {
    const numbers = toPieceNumbers(ex, order);
    if (!numbers) continue;
    fallback ??= numbers;
    const arrangement = numbers.map((n) => ex.pieces[n - 1].id);
    if (grammar.judgeArrangement(ex, arrangement, { pattern, canon }).verdict === want) return numbers.join(' ');
  }
  return (fallback ?? toPieceNumbers(ex, ex.example.tokens) ?? []).join(' ');
}

function builderItem(
  index: number,
  ex: grammar.BuilderExercise,
  pattern: GrammarPattern | undefined,
  arranged: string[],
  events: JsonObject[],
  attempt: grammar.GrammarAttempt | null,
  grade: grammar.GrammarGrade | null,
  state: 'graded' | 'unanswered',
): JsonObject {
  return {
    position: index + 1,
    state,
    patternId: ex.example.patternId,
    patternTitle: pattern?.title ?? null,
    prompt: ex.prompt,
    pieces: ex.pieces.map((p, n) => ({ n: n + 1, id: p.id, text: p.text })),
    expected: ex.example.ja,
    acceptedOrders: grammar.acceptedOrders(ex.example),
    arrangement: arranged,
    events,
    grade: grade ? { ...grade } : null,
    at: attempt?.at ?? null,
  };
}

function createState(env: DriveEnv, patterns: GrammarPattern[], params: GrammarParams, input: DriveInput): BuildState {
  const examples = grammar.pickExamples(patterns, {
    patternId: params.patternId,
    count: params.count,
    rng: env.rng,
  });
  const exercises = examples.map((e) => grammar.createBuilderExercise(e, env.rng));
  return {
    env,
    patterns,
    params,
    input,
    exercises,
    canon: japaneseCanon(),
    queue: [...input.answers],
    attempts: [],
    items: [],
    logs: [],
    noInput: input.answers.length === 0 && !input.auto,
    incomplete: false,
  };
}

function pieceText(ex: Exercise, id: number): string {
  return ex.pieces.find((p) => p.id === id)?.text ?? '';
}

function settle(s: BuildState, run: ExerciseRun, grade: grammar.GrammarGrade): void {
  const attempt: grammar.GrammarAttempt = {
    example: run.ex.example,
    patternId: run.ex.example.patternId,
    exercise: 'builder',
    grade,
    at: s.env.now().toISOString(),
  };
  run.attempt = attempt;
  s.attempts.push(attempt);
  persistAttempt(s.env.db, attempt);
}

/** Enter: judge the arrangement if it is complete, otherwise leave a notice. */
function submitRun(s: BuildState, run: ExerciseRun): void {
  if (run.arrangement.length !== run.ex.pieces.length) {
    run.events.push({
      type: 'notice',
      text: `Susunan belum lengkap (${run.arrangement.length} dari ${run.ex.pieces.length}).`,
    });
    return;
  }
  settle(s, run, grammar.judgeArrangement(run.ex, run.arrangement, { pattern: run.pattern, canon: s.canon }));
}

// ─── Tokens ──────────────────────────────────────────────────────────────────

function undo(run: ExerciseRun): void {
  run.arrangement.pop();
  run.events.push({ type: 'undo' });
}

function clear(run: ExerciseRun): void {
  run.arrangement.length = 0;
  run.events.push({ type: 'clear' });
}

function hint(run: ExerciseRun): void {
  const h = grammar.nextHint(run.ex, run.arrangement);
  run.events.push({
    type: 'hint',
    piece: h.pieceId === null ? null : pieceText(run.ex, h.pieceId),
    onTrack: h.onTrack,
  });
}

function skip(s: BuildState, run: ExerciseRun): void {
  run.events.push({ type: 'skip' });
  settle(s, run, grammar.skippedGrade(run.ex.example.ja));
}

/** A piece is picked by 1-based number, or by its exact text if not already used. */
function pick(run: ExerciseRun, token: string): void {
  const { ex, arrangement, events } = run;
  const piece = /^[1-9]\d*$/.test(token)
    ? ex.pieces[Number(token) - 1]
    : ex.pieces.find((p) => p.text === token && !arrangement.includes(p.id));

  if (!piece) {
    events.push({
      type: 'notice',
      text: `Potongan '${token}' tidak ada (pilih 1-${ex.pieces.length} atau teks potongan).`,
    });
  } else if (arrangement.includes(piece.id)) {
    events.push({ type: 'notice', text: `Potongan '${piece.text}' sudah dipakai.` });
  } else {
    arrangement.push(piece.id);
    events.push({ type: 'pick', piece: piece.text });
  }
}

function applyToken(s: BuildState, run: ExerciseRun, token: string) {
  if (run.attempt) {
    run.events.push({ type: 'ignored', input: token });
    return;
  }
  const low = token.toLowerCase();
  // Token aksi (u/c/h/s/enter) berhenti di sini; hanya token lain yang dianggap pilihan potongan.
  if (UNDO.has(low)) return undo(run);
  if (CLEAR.has(low)) return clear(run);
  if (HINT.has(low)) return hint(run);
  if (SKIP.has(low)) return skip(s, run);
  if (SUBMIT.has(low)) return submitRun(s, run);
  pick(run, token);
}

// ─── Per-exercise and session loop ───────────────────────────────────────────

/** Next planned input for an exercise: from the queue, or generated by auto mode. */
function nextPlanned(s: BuildState, i: number, ex: Exercise, pattern: Pattern): string | undefined {
  return s.queue.shift() ?? (s.input.auto ? autoBuilderActions(ex, concrete(s.input.auto, i), pattern, s.canon) : undefined);
}

function tokenize(planned: string): string[] {
  return planned.split(/\s+/).filter(Boolean);
}

function runLoop(s: BuildState): void {
  for (const [i, ex] of s.exercises.entries()) {
    const pattern = grammar.findPattern(s.patterns, ex.example.patternId);
    const planned = nextPlanned(s, i, ex, pattern);

    if (planned === undefined) {
      s.incomplete = true;
      s.items.push(builderItem(i, ex, pattern, [], [], null, null, 'unanswered'));
      return;
    }

    const run: ExerciseRun = { ex, pattern, arrangement: [], events: [], attempt: null };
    for (const token of tokenize(planned)) applyToken(s, run, token);
    // Enter implisit di akhir aksi, seperti menekan Enter pada layar interaktif.
    if (!run.attempt) submitRun(s, run);

    const settled = run.attempt;
    s.items.push(
      builderItem(
        i,
        ex,
        pattern,
        run.arrangement.map((id) => pieceText(ex, id)),
        run.events,
        settled,
        settled ? settled.grade : null,
        settled ? 'graded' : 'unanswered',
      ),
    );

    if (!settled) {
      s.incomplete = true;
      s.logs.push(
        `Peringatan: soal ${i + 1}: susunan belum lengkap, sesi dihentikan (potongan dipilih ${run.arrangement.length}/${ex.pieces.length}).`,
      );
      return;
    }
  }
}

function sessionStatus(s: BuildState): 'empty' | 'finished' | 'preview' | 'incomplete' {
  if (s.exercises.length === 0) return 'empty';
  if (!s.incomplete) return 'finished';
  return s.noInput ? 'preview' : 'incomplete';
}

function addUnusedWarning(s: BuildState): void {
  if (s.queue.length > 0) {
    s.logs.push(
      `Peringatan: ${s.queue.length} jawaban tidak terpakai (sesi ${s.incomplete ? 'berhenti lebih awal' : 'sudah selesai'}).`,
    );
  }
}

function buildSession(s: BuildState, status: ReturnType<typeof sessionStatus>): DriveOutput['session'] {
  return {
    kind: 'build',
    status,
    patternId: s.params.patternId ?? null,
    total: s.exercises.length,
    answered: s.attempts.length,
    items: s.items,
    summary: grammarSummary(s.attempts, s.patterns),
    attempts: s.attempts.map(attemptJson),
    unusedAnswers: [...s.queue],
  };
}

export function driveBuilder(env: DriveEnv, patterns: GrammarPattern[], params: GrammarParams, input: DriveInput): DriveOutput {
  const s = createState(env, patterns, params, input);
  runLoop(s);
  addUnusedWarning(s);

  return {
    logs: s.logs,
    session: buildSession(s, sessionStatus(s)),
    unit: { kind: 'grammar', attempts: s.attempts },
  };
}
