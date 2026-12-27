/** Pemformatan teks untuk layar quiz/statistik (murni, mudah diuji). Port dari render/question.py & summary.py. */

import type { Question, Result } from '@japanize/core';
import type { Verdict } from '@japanize/shared';

/** Padanan `{:g}` Python: 1.75 -> "1.75", 2 -> "2", 0.1+0.2 -> "0.3". */
export function fmtNumber(value: number, digits = 2): string {
  return String(Number(value.toFixed(digits)));
}

export function fmtSeconds(seconds: number): string {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return minutes ? `${minutes}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
}

export function accuracyVerdict(accuracy: number): string {
  if (accuracy >= 90) return 'Luar biasa!';
  if (accuracy >= 70) return 'Bagus — tinggal sedikit lagi.';
  if (accuracy >= 50) return 'Lumayan. Ulangi kata yang salah supaya menempel.';
  return 'Tetap semangat — ulangi lagi, pasti naik.';
}

/** Jawaban yang ditampilkan untuk sebuah soal ("a / b"). */
export function shownAnswer(q: Question): string {
  return q.shown.join(' / ');
}

export type Tone = 'ok' | 'warn' | 'err';

export interface FeedbackText {
  tone: Tone;
  /** label tebal berwarna, mis. "✓ Benar" */
  label: string;
  /** keterangan setelah label */
  detail: string;
}

/** Umpan balik per soal: benar / hampir benar / dilewati / salah (+ interpretasi romaji). */
export function describeFeedback(res: Result, streak = 0): FeedbackText {
  const shown = shownAnswer(res.question);
  const verdict: Verdict = res.verdict;
  if (verdict === 'correct') {
    let detail = `  ${shown}`;
    if (res.hints) detail += `  (hint ×${res.hints}, +${fmtNumber(res.points)})`;
    if (streak >= 3) detail += `  streak ×${streak}`;
    return { tone: 'ok', label: '✓ Benar', detail };
  }
  if (verdict === 'close') {
    return {
      tone: 'warn',
      label: '≈ Hampir benar',
      detail: `  jawabanmu “${res.given}”, tulisan yang benar: ${shown}`,
    };
  }
  if (verdict === 'skipped') {
    return { tone: 'warn', label: '→ Dilewati', detail: `  jawaban: ${shown}` };
  }
  let detail: string;
  if (res.given) {
    const given = res.interpreted && res.interpreted !== res.given ? `${res.given} → ${res.interpreted}` : res.given;
    detail = `  jawabanmu: ${given}  ·  benar: ${shown}`;
  } else {
    detail = `  benar: ${shown}`;
  }
  return { tone: 'err', label: '✗ Salah', detail };
}

/** "2026-12-16T01:02:03.000Z" -> "2026-12-16 08:02" (zona waktu lokal). */
export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
