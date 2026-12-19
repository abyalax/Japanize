/**
 * State sesi latihan Grammar Engine (P2.2 sentence builder, P2.3 translation).
 * Logika penilaian ada di @japanize/core/grammar; hook ini hanya mengelola state React
 * (soal ke-n, susunan, umpan balik, riwayat jawaban) dan memanggil `onAttempt` untuk pencatatan.
 *
 * Sesi dibuat SEKALI saat komponen mount (soal & urutan acak dipertahankan). Untuk memulai ulang,
 * ganti `key` komponen pemakainya.
 */

import * as grammar from '@japanize/grammar';
import type { GrammarExample, GrammarExerciseKind, GrammarPattern } from '@japanize/shared';
import { useCallback, useMemo, useState } from 'react';

type Canon = grammar.Canon;

export interface GrammarSessionOptions {
  patterns: readonly GrammarPattern[];
  examples: readonly GrammarExample[];
  /** dipanggil sekali per soal yang dijawab/dilewati (mis. untuk menyimpan ke SQLite) */
  onAttempt?: (attempt: grammar.GrammarAttempt) => void;
  now?: () => Date;
}

interface Flow<E extends { example: GrammarExample }> {
  total: number;
  index: number;
  finished: boolean;
  current: E | null;
  pattern: GrammarPattern | undefined;
  feedback: grammar.GrammarAttempt | null;
  attempts: grammar.GrammarAttempt[];
  summary: grammar.GrammarSessionSummary;
  /** simpan hasil penilaian; abaikan bila soal ini sudah dinilai */
  settle: (grade: grammar.GrammarGrade) => grammar.GrammarAttempt | null;
  next: () => void;
}

/** Alur umum: urutan soal, umpan balik, riwayat. */
function useExerciseFlow<E extends { example: GrammarExample }>(
  exercises: readonly E[],
  kind: GrammarExerciseKind,
  opts: GrammarSessionOptions,
): Flow<E> {
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<grammar.GrammarAttempt | null>(null);
  const [attempts, setAttempts] = useState<grammar.GrammarAttempt[]>([]);

  const current = exercises[index] ?? null;
  const pattern = current ? grammar.findPattern(opts.patterns, current.example.patternId) : undefined;

  const settle = useCallback(
    (grade: grammar.GrammarGrade): grammar.GrammarAttempt | null => {
      if (!current || feedback) return null;
      const attempt: grammar.GrammarAttempt = {
        example: current.example,
        patternId: current.example.patternId,
        exercise: kind,
        grade,
        at: (opts.now?.() ?? new Date()).toISOString(),
      };
      setFeedback(attempt);
      setAttempts((prev) => [...prev, attempt]);
      opts.onAttempt?.(attempt);
      return attempt;
    },
    [current, feedback, kind, opts.onAttempt, opts.now],
  );

  const next = useCallback(() => {
    if (!feedback) return;
    setFeedback(null);
    setIndex((i) => i + 1);
  }, [feedback]);

  const summary = useMemo(() => grammar.summarizeSession(attempts), [attempts]);

  return {
    total: exercises.length,
    index,
    finished: index >= exercises.length,
    current,
    pattern,
    feedback,
    attempts,
    summary,
    settle,
    next,
  };
}

// ------------------------------------------------------------------ sentence builder (P2.2)

export interface SentenceBuilderOptions extends GrammarSessionOptions {
  canon?: Canon;
  rng?: grammar.Rng;
}

export function useSentenceBuilder(opts: SentenceBuilderOptions) {
  const [exercises] = useState(() => opts.examples.map((e) => grammar.createBuilderExercise(e, opts.rng)));
  const flow = useExerciseFlow(exercises, 'builder', opts);
  const [arrangement, setArrangement] = useState<number[]>([]);
  const [hintPieceId, setHintPieceId] = useState<number | null>(null);
  const [offTrack, setOffTrack] = useState(false);

  const { current, feedback, settle, next: flowNext } = flow;
  const resetInput = useCallback(() => {
    setArrangement([]);
    setHintPieceId(null);
    setOffTrack(false);
  }, []);

  const pick = useCallback(
    (pieceId: number) => {
      if (!current || feedback) return;
      if (!current.pieces.some((p) => p.id === pieceId)) return;
      setArrangement((prev) => (prev.includes(pieceId) ? prev : [...prev, pieceId]));
      setHintPieceId(null);
      setOffTrack(false);
    },
    [current, feedback],
  );

  const undo = useCallback(() => {
    if (feedback) return;
    setArrangement((prev) => prev.slice(0, -1));
    setHintPieceId(null);
    setOffTrack(false);
  }, [feedback]);

  const clear = useCallback(() => {
    if (!feedback) resetInput();
  }, [feedback, resetInput]);

  const hint = useCallback(() => {
    if (!current || feedback) return;
    const result = grammar.nextHint(current, arrangement);
    setHintPieceId(result.pieceId);
    setOffTrack(!result.onTrack);
  }, [current, feedback, arrangement]);

  /** Nilai susunan saat ini. Hanya jalan bila semua potongan sudah dipakai. */
  const submit = useCallback(() => {
    if (!current || feedback || arrangement.length !== current.pieces.length) return null;
    const grade = grammar.judgeArrangement(current, arrangement, { pattern: flow.pattern, canon: opts.canon });
    return settle(grade);
  }, [current, feedback, arrangement, flow.pattern, opts.canon, settle]);

  const skip = useCallback(() => {
    if (!current) return null;
    return settle(grammar.skippedGrade(current.example.ja));
  }, [current, settle]);

  const next = useCallback(() => {
    flowNext();
    resetInput();
  }, [flowNext, resetInput]);

  const used = new Set(arrangement);
  return {
    ...flow,
    /** potongan belum terpakai, urutan acak soal */
    remaining: current ? current.pieces.filter((p) => !used.has(p.id)) : [],
    arrangement,
    complete: current ? arrangement.length === current.pieces.length : false,
    hintPieceId,
    offTrack,
    /** hasil penilaian builder terakhir (berisi `misplaced`) — hanya valid bila `feedback` ada */
    lastGrade: feedback ? (feedback.grade as grammar.BuilderGrade) : null,
    pick,
    undo,
    clear,
    hint,
    submit,
    skip,
    next,
  };
}

// ------------------------------------------------------------------ translation (P2.3)

export interface TranslationSessionOptions extends GrammarSessionOptions {
  direction: grammar.TranslationDirection;
  canon?: Canon;
  typo?: boolean;
}

export function useTranslationSession(opts: TranslationSessionOptions) {
  const [exercises] = useState(() => opts.examples.map((e) => grammar.createTranslationExercise(e, opts.direction)));
  const kind: GrammarExerciseKind = opts.direction === 'id-ja' ? 'translate-id-ja' : 'translate-ja-id';
  const flow = useExerciseFlow(exercises, kind, opts);
  const { current, feedback, settle } = flow;

  /** Nilai jawaban ketikan; teks kosong dihitung dilewati. */
  const submit = useCallback(
    (input: string) => {
      if (!current || feedback) return null;
      return settle(grammar.judgeTranslation(current, input, { canon: opts.canon, typo: opts.typo, pattern: flow.pattern }));
    },
    [current, feedback, flow.pattern, opts.canon, opts.typo, settle],
  );

  return { ...flow, direction: opts.direction, submit };
}
