/** Tipe bersama runner statis (mode non-interaktif untuk AI agent / CI). */

export const AUTO_MODES = ['correct', 'wrong', 'close', 'skip', 'cycle'] as const;
/**
 * Jawaban otomatis untuk soal yang belum punya jawaban eksplisit:
 * correct = jawaban benar · wrong = sengaja salah · close = hampir benar (typo / dua potongan tertukar,
 * bila memungkinkan) · skip = lewati · cycle = bergilir correct, wrong, close, skip.
 */
export type AutoMode = (typeof AUTO_MODES)[number];

export interface StepInput {
  /** perintah + argumen yang sudah dipisah (argv[0] = nama perintah, boleh diawali "/") */
  argv: string[];
  /** jawaban/aksi berurutan, satu elemen per soal (lihat docs/static-cli.md) */
  answers: string[];
  auto?: AutoMode;
  /** reseed RNG sebelum langkah ini */
  seed?: number;
  /** atur jam runtime sebelum langkah ini: ISO atau relatif (+2d, +3h, -1d) */
  now?: string;
}

export type JsonObject = { [key: string]: unknown };

export interface StepError {
  /** unknown-command: nama perintah tidak ada · usage: salah pakai/data tidak valid · internal: bug (TypeError dsb) */
  kind: 'unknown-command' | 'usage' | 'internal';
  message: string;
  hint?: string;
  stack?: string;
}

export interface StepResult {
  ok: boolean;
  /** baris perintah seperti yang diterima runner */
  input: string;
  /** nama kanonik perintah (alias sudah diresolusi); null bila tidak dikenal */
  command: string | null;
  args: string[];
  /** pesan yang di mode interaktif muncul di log dashboard */
  logs: string[];
  /** layar yang akan dibuka di mode interaktif (help, words, stats, quiz, build, ...) */
  screen: string | null;
  /** data layar read-only (words, stats, settings, patterns, ...) */
  view: JsonObject | null;
  /** hasil sesi latihan (quiz / build / translate) */
  session: JsonObject | null;
  error: StepError | null;
  /** true bila perintah meminta keluar (/exit); langkah berikutnya dilewati */
  exit: boolean;
}

export interface Envelope {
  ok: boolean;
  exitCode: number;
  seed: number;
  home: string;
  dataDir: string | null;
  steps: StepResult[];
}
