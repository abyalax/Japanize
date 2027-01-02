/**
 * Runner statis: `japanize run ...` — menjalankan setiap command/sub-command/flow di luar CLI
 * interaktif (tanpa TTY, tanpa Ink), supaya AI agent atau CI bisa mengujinya. Lihat docs/static-cli.md.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registry } from '../commands/registry';
import { renderStep } from '../features/quiz/render/render/renderStep.js';
import { parseRunnerArgs, RunnerArgError, type RunnerOptions } from './args.js';
import { StaticRuntime } from './runtime/runtime';
import { loadScript } from './script.js';
import type { Envelope, StepInput, StepResult } from './types.js';
import { commandInfo } from './views.js';

/** Folder data bawaan repo (fallback bila cwd bukan root repo dan tidak ada --data / env). */
const BUNDLED_DATA = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../data');

export interface IO {
  out: (text: string) => void;
  err: (text: string) => void;
}

const defaultIO: IO = { out: (t) => process.stdout.write(`${t}\n`), err: (t) => process.stderr.write(`${t}\n`) };

export const USAGE = `japanize run — jalankan command tanpa CLI interaktif

Pemakaian:
  japanize run [opsi] <perintah> [argumen...]      satu perintah
  japanize run [opsi] --script <file|->            banyak langkah (JSON atau teks)
  japanize run --list [--json]                     daftar semua perintah

Contoh:
  japanize run quiz 1-2 -d ja-meaning -m choice -n 5 --auto correct --json
  japanize run translate id-ja --seed 7 --answer "わたしはがくせいです" --answer ""
  japanize run build --auto cycle --fresh
  japanize run --set mode=flash --set count=3 quiz --answers '["","y","","n","","y"]'

Opsi runner (dikenali di mana pun; sisanya diteruskan ke perintah):
  --json            keluaran JSON (satu dokumen) alih-alih teks
  --compact         JSON satu baris
  --fresh           database sementara yang bersih (dihapus setelah selesai)
  --home <dir>      folder database (setara env JAPANIZE_HOME)
  --data <dir>      folder data kosakata (setara argumen posisi / JAPANIZE_DATA)
  --seed <n>        seed RNG (urutan soal deterministik; seed yang dipakai selalu dilaporkan)
  --now <waktu>     bekukan jam: ISO atau relatif (+2d, +3h, -1d) — untuk menguji /due
  --set k=v         jalankan /set k v sebelum perintah (boleh berulang)
  --answer <teks>   jawaban/aksi untuk satu soal (berulang, berurutan)
  --answers <json>  daftar jawaban sebagai JSON array
  --auto <mode>     correct | wrong | close | skip | cycle untuk soal tanpa jawaban eksplisit
  --script <file>   skrip multi-langkah (- = stdin)
  --bail            berhenti di galat pertama (skrip)
  --list            daftar perintah     -h, --help  bantuan ini
  --                 sisanya adalah argumen perintah apa adanya

Kode keluar: 0 semua langkah sukses · 1 ada langkah gagal · 2 salah pakai runner.`;

function listCommands(json: boolean, compact: boolean, io: IO): void {
  const commands = registry.all().map(commandInfo);
  const runner = {
    name: 'dashboard',
    path: ['dashboard'],
    depth: 0,
    usage: 'dashboard',
    summary: 'Status deck dan kata jatuh tempo (khusus runner)',
    aliases: ['status'],
    group: 'Runner',
    runnable: true,
    subcommands: [],
  };
  if (json) {
    io.out(JSON.stringify({ commands: [...commands, runner] }, null, compact ? undefined : 2));
    return;
  }
  let last = '';
  for (const c of commands) {
    const depth = Number(c.depth);
    if (depth === 0 && c.group !== last) io.out(`\n[${String(c.group)}]`);
    if (depth === 0) last = String(c.group);
    const aliases = c.aliases as string[];
    io.out(
      `${'  '.repeat(depth + 1)}${String(c.usage)} — ${String(c.summary)}${aliases.length ? `  (alias: ${aliases.join(', ')})` : ''}`,
    );
  }
  io.out('\n[Runner]\n  dashboard — Status deck dan kata jatuh tempo (alias: status)');
}

function fail(message: string, opts: Pick<RunnerOptions, 'json' | 'compact'>, io: IO): number {
  if (opts.json)
    io.out(JSON.stringify({ ok: false, exitCode: 2, error: { kind: 'runner', message } }, null, opts.compact ? undefined : 2));
  else io.err(`Error: ${message}\nLihat: japanize run --help`);
  return 2;
}

let epipeGuarded = false;
/** Keluaran dipotong pembaca (mis. `| head`): bukan galat bagi kita. Dipasang sekali per proses. */
function installEpipeGuard(): void {
  if (epipeGuarded) return;
  epipeGuarded = true;
  process.stdout.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code !== 'EPIPE') throw err;
  });
}

export async function runStatic(argv: string[], io: IO = defaultIO): Promise<number> {
  installEpipeGuard();
  let opts: RunnerOptions;
  try {
    opts = parseRunnerArgs(argv, 'cli');
  } catch (err) {
    return fail(
      (err as Error).message,
      { json: argv.includes('--json') || argv.includes('--compact'), compact: argv.includes('--compact') },
      io,
    );
  }

  if (opts.help && opts.step.argv.length === 0) {
    io.out(USAGE);
    return 0;
  }
  if (opts.list) {
    listCommands(opts.json, opts.compact, io);
    return 0;
  }

  let steps: StepInput[];
  let bail = opts.bail;
  let seed = opts.seed;
  let now = opts.now;
  try {
    if (opts.script) {
      if (opts.step.argv.length > 0) throw new RunnerArgError('Pilih salah satu: perintah langsung atau --script.');
      const script = loadScript(opts.script);
      steps = script.steps;
      bail ||= script.bail === true;
      seed ??= script.seed;
      now ??= script.now;
    } else if (opts.step.argv.length > 0) steps = [opts.step];
    else throw new RunnerArgError('Tidak ada perintah. Contoh: japanize run quiz --auto correct');
    const prelude = opts.sets.map((kv): StepInput => {
      const eq = kv.indexOf('=');
      return { argv: ['set', kv.slice(0, eq), kv.slice(eq + 1)], answers: [] };
    });
    steps = [...prelude, ...steps];
  } catch (err) {
    return fail((err as Error).message, opts, io);
  }

  let runtime: StaticRuntime;
  try {
    // In fresh mode or when custom home is specified, default to bundled data if no data dir is explicitly provided
    const dataDir = opts.data ?? (opts.fresh || opts.home ? BUNDLED_DATA : undefined);
    runtime = new StaticRuntime({ home: opts.home, data: dataDir, fresh: opts.fresh, seed, now });
  } catch (err) {
    return fail(`Gagal menyiapkan runtime: ${(err as Error).message}`, opts, io);
  }

  const results: StepResult[] = [];
  try {
    for (const step of steps) {
      const result = await runtime.run(step);
      results.push(result);
      if (!opts.json) io.out(renderStep(result));
      if (result.exit || (bail && !result.ok)) break;
    }
    const ok = results.every((r) => r.ok);
    if (opts.json) {
      const info = runtime.envelopeInfo as Pick<Envelope, 'seed' | 'home' | 'dataDir'>;
      const envelope: Envelope = {
        ok,
        exitCode: ok ? 0 : 1,
        seed: info.seed,
        home: info.home,
        dataDir: info.dataDir,
        steps: results,
      };
      io.out(JSON.stringify(envelope, null, opts.compact ? undefined : 2));
    }
    return ok ? 0 : 1;
  } finally {
    runtime.close();
  }
}
