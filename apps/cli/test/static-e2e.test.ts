/**
 * E2E jalur statis (`japanize run`, lihat docs/static-cli.md) lewat PROSES SUNGGUHAN.
 *
 * Beda dengan static-run.test.ts (in-process, hanya memastikan tidak ada galat routing/internal),
 * test ini men-spawn `node --import tsx apps/cli/src/index.tsx run ...` persis seperti AI agent / CI,
 * lalu memeriksa stdout, stderr, dan kode keluar. Tujuan utamanya: tidak ada command yang diam-diam
 * menghasilkan output KOSONG.
 *
 * Definisi "kosong" yang dijaga di sini:
 *  - JSON : langkah target tidak punya `logs`, `view`, `session`, maupun `error`.
 *  - Teks : blok keluaran setelah baris "$ <perintah>" tidak berisi apa pun.
 *  - View/session yang strukturnya ada tetapi isinya kosong padahal state-nya sudah disiapkan
 *    (mis. /stats setelah quiz harus melaporkan jawaban, /weak harus memuat kata salah).
 *
 * Cakupan:
 *  1. Satu kasus per node registry (`--list --json`) dengan state yang disiapkan, JSON + teks.
 *     Command baru tanpa kasus akan menggagalkan test "cakupan".
 *  2. Alias, pola grammar, dan kombinasi quiz (mode x arah x pelajaran).
 *  3. Flow stateful: stats/weak/history/retry/due, export -> reset -> import-progress,
 *     backup -> restore, add/edit/rm/search, import deck, persistensi antar-proses (--home).
 *  4. Opsi runner (--seed, --now, --set, --bail, --compact, stdin, kode keluar).
 *
 * Log hasil tiap pemanggilan ditulis ke file lewat logger bawaan (`@japanize/shared`):
 * `logs/japanize-<tanggal>.log` (folder lain: env JAPANIZE_E2E_LOG_DIR). Berguna untuk melihat
 * command mana yang kosong tanpa menjalankan ulang test.
 */
/** biome-ignore-all lint/complexity/noExcessiveLinesPerFunction: <> */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CASES, type Case } from './support/static-e2e-cases.js';
import {
  CONCURRENCY,
  cli,
  type Env,
  hasPayload,
  listCommands,
  logRun,
  makeEnv,
  runScript,
  type Step,
  type StepJson,
  textBlocks,
} from './support/static-e2e-harness.js';

/** Path yang dicakup test batch di bawah (bukan satu per satu di CASES). */
const BATCH_COVERED = new Set<string>();

function checkStep(c: Case, step: StepJson, after: StepJson[], env: Env): void {
  const ex = c.expect;
  const label = `/${c.path}`;
  const wantOk = ex.ok ?? true;

  assert.notEqual(step.error?.kind, 'internal', `${label}: galat internal -> ${step.error?.message}`);
  assert.notEqual(step.error?.kind, 'unknown-command', `${label}: tidak dikenali registry`);
  assert.equal(
    step.ok,
    wantOk,
    `${label}: ok=${step.ok}, error=${JSON.stringify(step.error)}, logs=${JSON.stringify(step.logs)}`,
  );
  if (ex.error) assert.equal(step.error?.kind, ex.error, `${label}: jenis galat`);
  if (!ex.empty) assert.ok(hasPayload(step), `${label}: KOSONG — tidak ada logs/view/session/error`);
  if (ex.screen !== undefined) assert.equal(step.screen, ex.screen, `${label}: screen`);
  if (ex.view) assert.equal(step.view?.kind, ex.view, `${label}: view.kind`);
  if (ex.session) assert.equal(step.session?.kind, ex.session, `${label}: session.kind`);
  if (ex.status) assert.equal(step.session?.status, ex.status, `${label}: session.status`);
  if (ex.log) assert.match(step.logs.join('\n'), ex.log, `${label}: logs`);
  ex.check?.(step, after, env);
}

describe('e2e statis: satu kasus per command (proses sungguhan, JSON + teks)', { concurrency: CONCURRENCY }, () => {
  for (const c of CASES) {
    test(`/${c.path}`, async () => {
      // ── JSON ──
      const env = makeEnv(c.path);
      const built = await c.build(env);
      const setup = built.setup ?? [];
      const steps: Step[] = [...setup, built.run, ...(built.after ?? [])];
      const { json, envelope, text } = await runScript(env, steps, { text: true });
      const idx = setup.length;
      const target = envelope.steps[idx];
      const after = envelope.steps.slice(idx + 1);
      logRun(`/${c.path}`, 'json', json, { ok: target?.ok, empty: target ? !hasPayload(target) : true });

      assert.equal(json.stderr, '', `/${c.path}: stderr harus kosong, ada: ${json.stderr.slice(0, 300)}`);
      assert.ok(target, `/${c.path}: langkah uji tidak ada di envelope (langkah sebelumnya gagal & --bail?)`);
      for (const [i, s] of envelope.steps.slice(0, idx).entries()) {
        assert.ok(s.ok, `penyiapan #${i + 1} (${s.input}) gagal: ${JSON.stringify(s.error)}`);
      }
      for (const s of after) assert.ok(s.ok, `pemeriksaan ${s.input} gagal: ${JSON.stringify(s.error)}`);
      checkStep(c, target, after, env);

      // Kode keluar: 0 bila semua langkah sukses, 1 bila ada yang gagal (langkah uji gagal dengan sengaja).
      const anyFailed = envelope.steps.some((s) => !s.ok);
      assert.equal(json.code, anyFailed ? 1 : 0, `/${c.path}: kode keluar`);
      assert.equal(envelope.exitCode, json.code);

      // ── Teks ──
      assert.ok(text, 'keluaran teks tidak ada');
      logRun(`/${c.path}`, 'text', text, { blocks: textBlocks(text.stdout).length });
      assert.equal(text.stderr, '', `/${c.path} (teks): stderr harus kosong`);
      const blocks = textBlocks(text.stdout);
      const block = blocks[idx];
      assert.ok(block, `/${c.path} (teks): blok keluaran langkah uji tidak ada:\n${text.stdout.slice(0, 300)}`);
      if (!c.expect.empty) {
        assert.notEqual(block.body, '', `/${c.path} (teks): KOSONG — hanya ada baris "$ ${block.header}"`);
        // Teks harus memuat pesan yang sama dengan JSON (bukan hanya sesuatu).
        // Nama file backup memuat cap waktu (beda tiap proses), jadi cap waktu dinormalisasi sebelum dibandingkan.
        const norm = (t: string) => t.replace(/\d{4}-\d{2}-\d{2}T[\d-]+Z/g, '<waktu>');
        const first = target.logs[0] ?? target.error?.message;
        if (first)
          assert.ok(
            norm(block.body).includes(norm(first.trim().split('\n')[0])),
            `/${c.path} (teks): tidak memuat "${first}":\n${block.body}`,
          );
      }
    });
    BATCH_COVERED.add(c.path);
  }
});

// ──────────────────────────────────────────────────────────────────────────────────────
// Cakupan registry
// ──────────────────────────────────────────────────────────────────────────────────────

describe('e2e statis: cakupan registry', () => {
  test('setiap node registry punya kasus e2e (command baru wajib ditambahkan ke CASES)', async () => {
    const commands = await listCommands();
    assert.ok(commands.length > 60, `registry hanya ${commands.length} node?`);
    const patternIds = new Set(
      commands.filter((c) => c.path[0] === 'patterns' && c.path.length === 2).map((c) => c.path.join(' ')),
    );
    const missing = commands.map((c) => c.path.join(' ')).filter((path) => !BATCH_COVERED.has(path) && !patternIds.has(path));
    assert.deepEqual(missing, [], `command tanpa kasus e2e: ${missing.join(', ')}`);
    const known = new Set(commands.map((c) => c.path.join(' ')));
    const stale = [...BATCH_COVERED].filter((p) => !known.has(p));
    assert.deepEqual(stale, [], `kasus untuk command yang sudah tidak ada: ${stale.join(', ')}`);
  });

  test('--list teks memuat semua command dan /help (view) memuat semua command registry', async () => {
    const commands = await listCommands();
    const env = makeEnv('help');
    const { envelope } = await runScript(env, ['/help']);
    const helpNames = new Set((envelope.steps[0].view?.commands as Array<{ path: string[] }>).map((c) => c.path.join(' ')));
    for (const c of commands) {
      if (c.path[0] === 'dashboard') continue; // perintah runner, bukan command registry
      assert.ok(helpNames.has(c.path.join(' ')), `/help tidak memuat /${c.path.join(' ')}`);
    }
    const text = await cli(['--list']);
    assert.equal(text.code, 0);
    for (const c of commands) assert.ok(text.stdout.includes(c.path.join(' ')), `--list (teks) tidak memuat ${c.path.join(' ')}`);
  });
});
