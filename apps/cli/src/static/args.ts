/**
 * Parser argumen runner statis: `japanize run [opsi runner] <perintah> [argumen perintah]`.
 *
 * Opsi runner dikenali di mana pun (sebelum maupun sesudah nama perintah) dan dicabut dari argv;
 * sisanya diteruskan apa adanya ke handler perintah. Opsi runner sengaja tidak bentrok dengan flag
 * perintah yang ada (-d -l -m -n --weak --due --shuffle --typo --hints --cooked ...). Gunakan `--`
 * untuk memaksa semua token sesudahnya dianggap argumen perintah.
 */
import { AUTO_MODES, type AutoMode, type StepInput } from './types.js';

export class RunnerArgError extends Error {}

export interface RunnerOptions {
  json: boolean;
  compact: boolean;
  fresh: boolean;
  bail: boolean;
  list: boolean;
  help: boolean;
  home?: string;
  data?: string;
  script?: string;
  /** --set kunci=nilai (berulang): dijalankan sebagai /set sebelum langkah utama */
  sets: string[];
  seed?: number;
  now?: string;
  step: StepInput;
}

/** Opsi yang hanya berarti untuk proses (bukan per langkah); ditolak di baris skrip. */
const GLOBAL_ONLY = new Set([
  '--json',
  '--compact',
  '--fresh',
  '--bail',
  '--list',
  '--help',
  '-h',
  '--home',
  '--data',
  '--script',
  '--set',
]);
const BOOL_FLAGS = new Set(['--json', '--compact', '--fresh', '--bail', '--list', '--help', '-h']);
const VALUE_FLAGS = new Set(['--home', '--data', '--script', '--set', '--seed', '--now', '--auto', '--answer', '--answers']);

export function isAutoMode(value: string): value is AutoMode {
  return (AUTO_MODES as readonly string[]).includes(value);
}

function parseSeed(raw: string): number {
  if (!/^-?\d+$/.test(raw.trim())) throw new RunnerArgError(`--seed harus bilangan bulat, bukan '${raw}'.`);
  return Number(raw) >>> 0;
}

function parseAnswersJson(raw: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new RunnerArgError(`--answers harus berupa JSON array, mis. '["わたし","guru"]'. Diterima: ${raw}`);
  }
  if (!Array.isArray(parsed)) throw new RunnerArgError('--answers harus berupa JSON array.');
  return parsed.map((v) => String(v));
}

function createRunnerOptions(): RunnerOptions {
  return {
    json: false,
    compact: false,
    fresh: false,
    bail: false,
    list: false,
    help: false,
    sets: [],
    step: { argv: [], answers: [] },
  };
}

function splitFlagToken(token: string): {
  flag: string;
  inline?: string;
} {
  if (!token.startsWith('--') || !token.includes('=')) return { flag: token };
  const separator = token.indexOf('=');

  return {
    flag: token.slice(0, separator),
    inline: token.slice(separator + 1),
  };
}

function parseBooleanFlag(flag: string, inline: string | undefined, out: RunnerOptions): void {
  if (inline !== undefined) {
    throw new RunnerArgError(`Opsi ${flag} tidak menerima nilai.`);
  }

  switch (flag) {
    case '--json':
      out.json = true;
      break;
    case '--compact':
      out.compact = true;
      break;
    case '--fresh':
      out.fresh = true;
      break;
    case '--bail':
      out.bail = true;
      break;
    case '--list':
      out.list = true;
      break;
    default:
      out.help = true;
      break;
  }
}

function assignValueFlag(flag: string, value: string, out: RunnerOptions): void {
  switch (flag) {
    case '--home':
      out.home = value;
      break;

    case '--data':
      out.data = value;
      break;

    case '--script':
      out.script = value;
      break;

    case '--set':
      if (!/^[A-Za-z]+=/.test(value)) {
        throw new RunnerArgError(`--set harus berbentuk kunci=nilai, bukan '${value}'.`);
      }
      out.sets.push(value);
      break;

    case '--seed':
      out.seed = parseSeed(value);
      out.step.seed = out.seed;
      break;

    case '--now':
      out.now = value;
      out.step.now = value;
      break;

    case '--auto':
      if (!isAutoMode(value)) {
        throw new RunnerArgError(`--auto tidak dikenal: '${value}'. Pilihan: ${AUTO_MODES.join(', ')}.`);
      }
      out.step.auto = value;
      break;

    case '--answer':
      out.step.answers.push(value);
      break;

    case '--answers':
      out.step.answers.push(...parseAnswersJson(value));
      break;
  }
}

function parseValueFlag(
  flag: string,
  inline: string | undefined,
  argv: readonly string[],
  index: number,
  out: RunnerOptions,
): number {
  const value = inline ?? argv[index + 1];
  if (value === undefined) throw new RunnerArgError(`Opsi ${flag} membutuhkan nilai.`);

  assignValueFlag(flag, value, out);

  return inline !== undefined ? index : index + 1;
}

export function parseRunnerArgs(argv: readonly string[], scope: 'cli' | 'line' = 'cli'): RunnerOptions {
  const out = createRunnerOptions();

  // `while` dipakai (bukan `for`) karena konsumsi --flag <value> perlu melompati token nilai: posisi
  // berikutnya tidak selalu "+1" dari posisi saat ini, jadi tidak cocok dengan counter `for` biasa.
  let i = 0;
  while (i < argv.length) {
    const token = argv[i];

    if (token === '--') {
      out.step.argv.push(...argv.slice(i + 1));
      break;
    }

    const { flag, inline } = splitFlagToken(token);

    const isBool = BOOL_FLAGS.has(flag);
    const isValue = VALUE_FLAGS.has(flag);

    if (!isBool && !isValue) {
      out.step.argv.push(token);
      i += 1;
      continue;
    }

    if (scope === 'line' && GLOBAL_ONLY.has(flag))
      throw new RunnerArgError(`Opsi ${flag} hanya boleh di baris perintah runner, bukan di dalam skrip.`);

    if (isBool) {
      parseBooleanFlag(flag, inline, out);
      i += 1;
      continue;
    }

    i = parseValueFlag(flag, inline, argv, i, out) + 1;
  }

  // --compact = JSON satu baris.
  if (out.compact) {
    out.json = true;
  }

  return out;
}
