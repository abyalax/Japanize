/**
 * Lane statis (`japanize run`, lihat docs/static-cli.md): memastikan SETIAP command dan
 * sub-command di registry bisa dijalankan lewat StaticRuntime (bukan hanya tipe yang
 * compile, tapi benar-benar dieksekusi oleh tsx/esbuild), dan argumennya diteruskan utuh
 * ke config tiap perintah (quiz/build/translate/set ...).
 *
 * Regresi langsung yang dijaga test ini: barrel file (mis. apps/cli/src/static/quiz/index.ts)
 * yang me-re-export nama type-only lewat `export { X } from './mod'` alih-alih
 * `export type { X } from './mod'`. Itu valid untuk tsc, tapi esbuild/tsx (transpile per-file,
 * tanpa info tipe) mengubahnya jadi impor nilai yang tidak ada -> SyntaxError saat modul
 * dimuat, sebelum satu baris pun sempat jalan. Kalau regresi itu muncul lagi, seluruh file
 * test ini gagal memuat (bukan cuma satu assertion merah).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registry } from '../src/commands/registry.js';
import { runStatic } from '../src/static/index.js';
import { StaticRuntime } from '../src/static/runtime.js';
import type { StepInput, StepResult } from '../src/static/types.js';

/** Jalankan satu langkah di runtime statis baru (database/deck sementara, dibuang setelahnya). */
async function runOnce(step: StepInput): Promise<StepResult> {
  const runtime = new StaticRuntime({ fresh: true });
  try {
    return await runtime.run(step);
  } finally {
    runtime.close();
  }
}

/** Jalankan beberapa langkah berurutan di SATU runtime (state ikut, seperti --script). */
async function runFlow(steps: StepInput[]): Promise<StepResult[]> {
  const runtime = new StaticRuntime({ fresh: true });
  try {
    const results: StepResult[] = [];
    for (const step of steps) results.push(await runtime.run(step));
    return results;
  } finally {
    runtime.close();
  }
}

function captureIO() {
  const out: string[] = [];
  const err: string[] = [];
  return { io: { out: (t: string) => out.push(t), err: (t: string) => err.push(t) }, out, err };
}

// --------------------------------------------------------------------------------------
// Setiap node di registry (termasuk grup "set") harus bisa diresolve dan dijalankan tanpa
// galat routing (unknown-command) atau bug (internal). Dijalankan dari registry.all() agar
// test ini otomatis ikut mencakup command baru, tidak perlu daftar nama di-hardcode.
// --------------------------------------------------------------------------------------
test('setiap command dan sub-command di registry bisa dijalankan lewat StaticRuntime', async () => {
  const nodes = registry.all();
  assert.ok(nodes.length > 10, 'registry harus memuat semua command CLI');

  for (const node of nodes) {
    const path = [...node.path];
    const result = await runOnce({ argv: path, answers: [] });

    if (result.error) {
      assert.notEqual(
        result.error.kind,
        'internal',
        `/${path.join(' ')} melempar galat internal (kemungkinan bug): ${result.error.message}`,
      );
      assert.notEqual(result.error.kind, 'unknown-command', `/${path.join(' ')} tidak ditemukan lewat registry.resolve`);
    }

    if (node.handler === undefined) {
      // Grup tanpa handler (mis. /set) hanya valid lewat sub-perintahnya.
      assert.equal(result.error?.kind, 'usage', `/${path.join(' ')} adalah grup, harusnya menolak tanpa sub-perintah`);
    } else if (!result.error) {
      // Dipanggil bare (tanpa argumen) dan sukses -> command path yang dilaporkan harus sama persis.
      assert.equal(result.command, path.join(' '));
    }
  }
});

test('--list --json melaporkan seluruh pohon registry dengan flag runnable yang benar', async () => {
  const { io, out } = captureIO();
  const exitCode = await runStatic(['--list', '--json'], io);
  assert.equal(exitCode, 0);

  const payload = JSON.parse(out.join('\n')) as { commands: Array<{ path: string[]; runnable: boolean }> };
  const byPath = new Map(payload.commands.map((c) => [c.path.join(' '), c]));

  for (const node of registry.all()) {
    const listed = byPath.get(node.path.join(' '));
    assert.ok(listed, `/${node.path.join(' ')} tidak muncul di --list`);
    assert.equal(listed?.runnable, node.handler !== undefined, `flag runnable salah untuk /${node.path.join(' ')}`);
  }
  // "dashboard" adalah alias khusus runner, bukan node registry, tapi harus tetap ada.
  assert.ok(byPath.has('dashboard'));
});

// --------------------------------------------------------------------------------------
// Arg-passing: setiap config (-d, -m, -n, --seed, ...) harus benar-benar sampai ke perintah,
// bukan cuma diparsing lalu dibuang. Dicek lewat `session.config` yang dikembalikan runtime.
// --------------------------------------------------------------------------------------
test('/quiz meneruskan -d/-m/-n/--seed ke config sesi, dan --seed membuat soal deterministik', async () => {
  const step: StepInput = {
    argv: ['quiz', '1', '-d', 'ja-id', '-m', 'choice', '-n', '2'],
    answers: [],
    seed: 7,
    auto: 'correct',
  };
  const a = await runOnce(step);
  const b = await runOnce(step);
  assert.equal(a.ok, true);

  const config = a.session?.config as Record<string, unknown>;
  assert.deepEqual([config.direction, config.mode, config.count], ['ja-id', 'choice', 2]);

  const promptsOf = (r: StepResult) => (r.session?.questions as Array<{ prompt: string }>).map((q) => q.prompt);
  assert.deepEqual(promptsOf(a), promptsOf(b), 'seed yang sama harus menghasilkan urutan soal yang sama');
});

test('/set <kunci> <nilai> mengubah pengaturan dan bertahan untuk langkah berikutnya di runtime yang sama', async () => {
  const [, after] = await runFlow([
    { argv: ['set', 'direction', 'ja-id'], answers: [] },
    { argv: ['direction'], answers: [] }, // tanpa argumen = tampilkan nilai saat ini
  ]);
  assert.equal(after.ok, true);
  assert.match(after.logs.join(' '), /ja-id|Jepang.*Indonesia/i);
});

test('/build dan /translate (Grammar engine) jalan di static runner dengan --auto', async () => {
  const build = await runOnce({ argv: ['build', '1', '2'], answers: [], auto: 'correct' });
  assert.equal(build.ok, true);
  assert.equal(build.session?.kind, 'build');

  const translate = await runOnce({ argv: ['translate', 'id-ja', '1', '1'], answers: [], auto: 'correct' });
  assert.equal(translate.ok, true);
  assert.equal(translate.session?.kind, 'translate');
});

test('skrip multi-langkah: /quiz --auto wrong lalu /retry mewarisi kata yang salah dari langkah sebelumnya', async () => {
  const [quiz, retry] = await runFlow([
    { argv: ['quiz', '1', '-n', '2'], answers: [], auto: 'wrong', seed: 3 },
    { argv: ['retry'], answers: [], auto: 'correct' },
  ]);
  assert.equal(quiz.ok, true);
  assert.equal((quiz.session?.wrong as unknown[]).length, 2);
  assert.equal(retry.ok, true);
  assert.equal(retry.session?.total, 2);
});
