/**
 * Skrip multi-langkah untuk menguji alur yang butuh state antar perintah (quiz -> /retry -> /stats,
 * /export -> /import-progress, /backup -> /restore, ...). Dua format:
 *
 * 1. JSON  : array langkah, atau { seed, now, bail, steps: [...] }. Langkah = string baris perintah,
 *            atau { command | argv, args?, answers?, auto?, seed?, now? }.
 * 2. Teks  : satu perintah per baris, boleh membawa opsi runner per langkah (--answer, --auto, --seed,
 *            --now). Baris kosong dan yang diawali # diabaikan. Kutip "..." menjaga spasi.
 */
import { readFileSync } from 'node:fs';
import { tokenize } from '@japanize/shared';
import { isAutoMode, parseRunnerArgs, RunnerArgError } from './args.js';
import type { AutoMode, StepInput } from './types.js';

export interface LoadedScript {
  steps: StepInput[];
  seed?: number;
  now?: string;
  bail?: boolean;
}

function fromLine(line: string): StepInput {
  return parseRunnerArgs(tokenize(line), 'line').step;
}

function fromJsonStep(raw: unknown, index: number): StepInput {
  const where = `langkah #${index + 1}`;
  if (typeof raw === 'string') return fromLine(raw);
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new RunnerArgError(`Skrip: ${where} harus string atau objek.`);
  }
  const o = raw as Record<string, string | number | string[]>;
  let argv: string[];
  if (Array.isArray(o.argv)) argv = o.argv.map(String);
  else if (typeof o.command === 'string') {
    const base = tokenize(o.command);
    argv = Array.isArray(o.args) ? [...base, ...o.args.map(String)] : base;
  } else throw new RunnerArgError(`Skrip: ${where} butuh "command" atau "argv".`);

  const step: StepInput = { argv, answers: [] };
  if (o.answers !== undefined) {
    if (!Array.isArray(o.answers)) throw new RunnerArgError(`Skrip: ${where}: "answers" harus array.`);
    step.answers = o.answers.map((v) => String(v));
  }
  if (o.auto !== undefined) {
    if (typeof o.auto !== 'string' || !isAutoMode(o.auto)) throw new RunnerArgError(`Skrip: ${where}: "auto" tidak valid.`);
    step.auto = o.auto as AutoMode;
  }
  if (o.seed !== undefined) {
    if (!Number.isInteger(o.seed)) throw new RunnerArgError(`Skrip: ${where}: "seed" harus bilangan bulat.`);
    step.seed = (o.seed as number) >>> 0;
  }
  if (o.now !== undefined) step.now = String(o.now);
  return step;
}

export function parseScript(text: string): LoadedScript {
  const trimmed = text.trim();
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    let data: unknown;
    try {
      data = JSON.parse(trimmed);
    } catch (err) {
      throw new RunnerArgError(`Skrip JSON tidak valid: ${(err as Error).message}`);
    }
    const doc = Array.isArray(data) ? { steps: data } : (data as Record<string, unknown | string[]>);
    if (!Array.isArray(doc.steps)) throw new RunnerArgError('Skrip JSON butuh array "steps".');
    return {
      steps: doc.steps.map((r, i) => fromJsonStep(r, i)),
      seed: typeof doc.seed === 'number' ? doc.seed >>> 0 : undefined,
      now: typeof doc.now === 'string' ? doc.now : undefined,
      bail: doc.bail === true,
    };
  }
  const steps = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map(fromLine);
  return { steps };
}

/** `-` = baca stdin. */
export function loadScript(path: string): LoadedScript {
  try {
    return parseScript(readFileSync(path === '-' ? 0 : path, 'utf8'));
  } catch (err) {
    if (err instanceof RunnerArgError) throw err;
    throw new RunnerArgError(`Tidak bisa membaca skrip '${path}': ${(err as Error).message}`);
  }
}
