/** Teks dan ikon bersama untuk layar belajar (murni, tanpa Ink). */
import { type JlptLevel, refKey, type Step, type UnitRef, type UnitStatus } from '@japanize/onboarding';

/** Terminal tanpa warna / non-TTY memakai ikon ASCII (docs/onboarding: edge case aksesibilitas). */
const ASCII = Boolean(process.env.NO_COLOR) || process.env.TERM === 'dumb';

const ICONS: Record<UnitStatus | 'next', { unicode: string; ascii: string }> = {
  passed: { unicode: '✓', ascii: '[x]' },
  'in-progress': { unicode: '◐', ascii: '[~]' },
  available: { unicode: '○', ascii: '[ ]' },
  unavailable: { unicode: '·', ascii: '[.]' },
  skipped: { unicode: '–', ascii: '[-]' },
  next: { unicode: '▶', ascii: '[>]' },
};

export const statusIcon = (status: UnitStatus | 'next'): string => (ASCII ? ICONS[status].ascii : ICONS[status].unicode);

/** Status selalu dibawa ikon DAN kata, tidak hanya warna. */
export const STATUS_WORD: Record<UnitStatus, string> = {
  passed: 'lulus',
  'in-progress': 'berjalan',
  available: 'tersedia',
  unavailable: 'segera hadir',
  skipped: 'dilewati',
};

const TRACK_LABEL: Record<string, string> = { lesson: 'Lesson', grammar: 'Grammar', sentences: 'Sentences' };

export function trackLabel(track: string): string {
  return TRACK_LABEL[track] ?? track.charAt(0).toUpperCase() + track.slice(1);
}

/** "Lesson 1", "Grammar 3". */
export const unitLabel = (ref: UnitRef): string => `${trackLabel(ref.track)} ${ref.number}`;

export const LEVEL_DESCRIPTION: Record<JlptLevel, string> = {
  N5: 'pemula',
  N4: 'dasar lanjutan',
  N3: 'menengah',
  N2: 'menengah atas',
  N1: 'mahir',
};

export const MODE_NAME: Record<string, string> = {
  type: 'ketik jawaban',
  choice: 'pilihan ganda',
  flash: 'flashcard',
  build: 'susun kalimat',
  'translate-id-ja': 'terjemah Indonesia → Jepang',
  'translate-ja-id': 'terjemah Jepang → Indonesia',
};

export const modeName = (mode: string | undefined): string => (mode ? (MODE_NAME[mode] ?? mode) : '-');

export function percent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

/** Bar progres teks: "████░░░░░░". */
export function bar(done: number, total: number, width = 10): string {
  const filled = total > 0 ? Math.round((done / total) * width) : 0;
  const full = ASCII ? '#' : '█';
  const empty = ASCII ? '.' : '░';
  return full.repeat(filled) + empty.repeat(Math.max(0, width - filled));
}

/** Keterangan di kanan baris peta. */
export function hintText(step: Step, hint?: { kind: string; ref?: UnitRef }): string {
  if (step.status === 'passed') return `${percent(step.bestAccuracy)}   ${step.attempts} percobaan`;
  if (hint?.kind === 'next') return 'berikutnya';
  if (hint?.kind === 'after' && hint.ref) return `disarankan setelah ${unitLabel(hint.ref)}`;
  if (hint?.kind === 'coming-soon' || step.status === 'unavailable') return 'segera hadir (data belum tersedia)';
  if (hint?.kind === 'skipped-by-level' || step.status === 'skipped') return 'dilewati';
  if (step.status === 'in-progress') return `berjalan${step.attempts > 0 ? ` · ${percent(step.bestAccuracy)} terbaik` : ''}`;
  return '';
}

export const stepKey = (step: Step): string => refKey(step.ref);
