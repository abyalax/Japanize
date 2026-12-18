/**
 * Hook sesi quiz (P1.3 + P1.4): membungkus QuizRun (@japanize/core) menjadi state React.
 * UI-agnostic — dipakai apps/cli/src/screens/Quiz.tsx dan nanti apps/web.
 */

import { type Question, type QuizConfig, QuizRun, type QuizStats, type Result } from '@japanize/core';
import type { QuizSessionSummary } from '@japanize/shared';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';

export interface QuizOutcome {
  /** true bila pengguna menghentikan quiz sebelum semua soal terjawab */
  stopped: boolean;
  summary: QuizSessionSummary;
}

export interface UseQuizOptions {
  questions: readonly Question[];
  config: QuizConfig;
  /** statistik yang diperbarui tiap jawaban (mis. StatsStore dari useProgress) */
  stats?: QuizStats;
  /**
   * Dipanggil tepat sekali saat sesi berakhir (selesai, dihentikan, atau layar ditutup) bila
   * minimal satu soal sudah dijawab — tempat menyimpan sesi ke database.
   */
  onFinish?: (run: QuizRun, outcome: QuizOutcome) => void;
}

export interface LastAnswer {
  result: Result;
  /** streak setelah jawaban ini */
  streak: number;
}

export interface QuizState {
  total: number;
  /** nomor soal (1-based) yang sedang dikerjakan */
  position: number;
  points: number;
  streak: number;
  /** soal aktif; null setelah sesi berakhir */
  current: Question | null;
  last: LastAnswer | null;
  /** sesi berakhir (selesai atau dihentikan) */
  finished: boolean;
  stopped: boolean;
  summary: QuizSessionSummary | null;
  results: readonly Result[];
  /** soal yang salah/dilewati (bahan /retry) */
  wrongQuestions: Question[];
  submit(text: string): void;
  submitChoice(position: number): void;
  /** flashcard: pengguna menilai dirinya sendiri */
  grade(ok: boolean): void;
  skip(): void;
  /** hint berikutnya; null bila hint dimatikan */
  requestHint(): string | null;
  stop(): void;
  /** pause quiz (bekukan state) */
  pause(): void;
  /** resume quiz (lanjutkan setelah pause) */
  resume(): void;
  /** cek apakah quiz sedang di-pause */
  isPaused(): boolean;
}

export function useQuiz(options: UseQuizOptions): QuizState {
  const runRef = useRef<QuizRun | null>(null);
  if (runRef.current === null) {
    runRef.current = new QuizRun(options.questions, options.config, options.stats);
  }
  const run = runRef.current;

  const [last, setLast] = useState<LastAnswer | null>(null);
  const [outcome, setOutcome] = useState<QuizOutcome | null>(null);
  const [paused, setPaused] = useState(false);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const reported = useRef(false);
  const onFinish = useRef(options.onFinish);
  onFinish.current = options.onFinish;

  const conclude = useCallback(
    (stopped: boolean) => {
      if (reported.current) return;
      reported.current = true;
      const result: QuizOutcome = { stopped, summary: run.summary() };
      setOutcome(result);
      if (run.results.length > 0) onFinish.current?.(run, result);
    },
    [run],
  );

  // Sesi tanpa soal langsung selesai; layar yang ditutup di tengah quiz tetap menyimpan hasil sementara.
  useEffect(() => {
    if (run.finished) conclude(false);
    return () => {
      if (!reported.current && run.results.length > 0) {
        reported.current = true;
        onFinish.current?.(run, { stopped: true, summary: run.summary() });
      }
    };
  }, [run, conclude]);

  const afterAnswer = useCallback(
    (result: Result) => {
      setLast({ result, streak: run.streak });
      if (run.finished) conclude(false);
      else rerender();
    },
    [run, conclude],
  );

  return {
    total: run.total,
    position: run.position,
    points: run.points,
    streak: run.streak,
    current: run.finished ? null : run.current,
    last,
    finished: outcome !== null,
    stopped: outcome?.stopped ?? false,
    summary: outcome?.summary ?? null,
    results: run.results,
    wrongQuestions: run.wrongQuestions(),
    submit: (text) => afterAnswer(run.submit(text)),
    submitChoice: (position) => afterAnswer(run.submitChoice(position)),
    grade: (ok) => afterAnswer(run.grade(ok)),
    skip: () => afterAnswer(run.skip()),
    requestHint: () => run.hint(),
    stop: () => conclude(true),
    pause: () => setPaused(true),
    resume: () => setPaused(false),
    isPaused: () => paused,
  };
}
