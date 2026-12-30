import type { Env } from '../static-e2e-harness';
import { backupCases } from './backup-case';
import { dataCases } from './data-case';
import { grammarCases } from './grammar-case';
import { onboardingCases } from './onboarding-case';
import { previewCases } from './preview-case';
import { quizCases } from './quiz-case';
import { settingsCases } from './settings-case';
import { statsCases } from './stats-case';
import { systemCases } from './system-case';

/** JSON value valid pada boundary proses CLI. */
export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

/**
 * Object hasil parse JSON CLI. Bentuk payload tiap command berbeda-beda, jadi akses
 * field spesifik tetap perlu assertion di test; jangan menyebarkan generic `Json<T>`.
 */
// biome-ignore lint/suspicious/noExplicitAny: <>
export type JsonObject = Record<string, any>;

export interface ProcessResult {
  /** Exit code proses anak; dipertahankan sebagai `code` agar sesuai API child-process. */
  code: number;
  stdout: string;
  stderr: string;
}

export interface CliError {
  kind: string;
  message: string;
  hint?: string;
}

export interface StepResult<TSession extends JsonObject = JsonObject> {
  ok: boolean;
  input: string;
  command: string | null;
  args: string[];
  logs: string[];
  screen: string | null;
  view: JsonObject | null;
  session: TSession | null;
  error: CliError | null;
  exit: boolean;
}

export interface ScriptResult<TSession extends JsonObject = JsonObject> {
  ok: boolean;
  exitCode: number;
  seed: number;
  home: string;
  dataDir: string | null;
  steps: StepResult<TSession>[];
}

export interface TextBlock {
  header: string;
  body: string;
}

export type ScriptStep = string | CommandStep;

export interface CommandStep {
  command: string;
  answers?: string[];
}

export interface ScriptRunResult<TSession extends JsonObject = JsonObject> {
  json: ProcessResult;
  envelope: ScriptResult<TSession>;
  text: ProcessResult | undefined;
}

export interface Built {
  /** langkah penyiapan state (harus sukses), jalan di proses yang sama dengan langkah uji */
  setup?: ScriptStep[];
  /** langkah yang diuji (langkah terakhir sebelum `after`) */
  run: ScriptStep;
  /** langkah pemeriksaan sesudahnya (mis. /stats untuk memastikan efeknya tersimpan) */
  after?: ScriptStep[];
}

export interface Expect {
  /** default true; false = langkah uji harus gagal dengan `error` */
  ok?: boolean;
  error?: 'usage' | 'unknown-command';
  screen?: string | null;
  view?: string;
  session?: 'quiz' | 'build' | 'translate';
  status?: string;
  /** dicocokkan ke logs.join("\n") */
  log?: RegExp;
  /** hanya command ini yang boleh tanpa keluaran sama sekali */
  empty?: true;
  /** pemeriksaan tambahan: langkah uji, hasil langkah `after`, env kasus */
  check?: (step: StepResult, after: StepResult[], env: Env) => void;
}

export interface Case {
  /** path persis di registry, mis. "set dataDir" */
  path: string;
  build: (env: Env) => Built | Promise<Built>;
  expect: Expect;
}

export const CASES: Case[] = [
  ...quizCases(),
  ...grammarCases(),
  ...onboardingCases(),
  ...settingsCases(),
  ...previewCases(),
  ...dataCases(),
  ...backupCases(),
  ...statsCases(),
  ...systemCases(),
];
