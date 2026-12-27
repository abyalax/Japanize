import { useState } from 'react';
import { useScreenSummary } from '../../shell/transcript.js';

/** Summary of a practice session: how many questions were completed, if it was finished. */
export function useExerciseSummary(session: number, title: string) {
  const [result, setResult] = useState<{ session: number; count: number } | null>(null);
  const done = result?.session === session ? result.count : null;
  useScreenSummary([done === null ? `${title}: ditinggalkan sebelum selesai` : `${title}: ${done} soal selesai`]);
  return { complete: (count: number) => setResult({ session, count }) };
}
