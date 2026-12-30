/**
 * E2E jalur statis (`japanize run`) lewat PROSES SUNGGUHAN: alias, pola grammar, dan kontrol sesi.
 * Memeriksa alias, kombinasi argumen quiz, dan aksi di dalam sesi build/quiz.
 * Infrastruktur bersama ada di support/static-e2e-harness.ts; dokumentasi lengkap di static-e2e.test.ts.
 */
// biome-ignore-all lint/complexity/noExcessiveLinesPerFunction: Test infrastructure with related controls grouped for cohesion
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { JsonObject, StepResult } from './cases/index.js';
import { questionsOf, WRONG_QUIZ } from './cases/quiz-case.js';
import { CONCURRENCY, PATTERN_COUNT, resultsOf } from './index.js';
import { cli, hasPayload, listCommands, logRun, makeEnv, parseEnvelope, runScript, textBlocks } from './static-e2e-harness.js';

// ──────────────────────────────────────────────────────────────────────────────────────
// Alias, pola grammar, kombinasi quiz
// ──────────────────────────────────────────────────────────────────────────────────────

describe('e2e statis: alias dan kombinasi argumen', { concurrency: CONCURRENCY }, () => {
  test('setiap alias meresolusi ke command kanonik yang sama (tanpa galat internal)', async () => {
    const commands = await listCommands();
    const aliasSteps: Array<{ alias: string; canonical: string; argv: string }> = [];
    for (const c of commands) {
      for (const alias of c.aliases) {
        if (c.path.join(' ') === 'exit') continue; // /exit menghentikan sisa skrip, dites terpisah
        const argv = [...c.path.slice(0, -1), alias].join(' ');
        aliasSteps.push({ alias, canonical: c.path.join(' '), argv });
      }
    }
    assert.ok(aliasSteps.length > 20, `hanya ${aliasSteps.length} alias ditemukan`);
    const env = makeEnv('alias');
    const { json, envelope } = await runScript(
      env,
      aliasSteps.map((a) => `/${a.argv}`),
    );
    logRun('alias', 'json', json, { aliases: aliasSteps.length });
    assert.equal(envelope.steps.length, aliasSteps.length);
    for (const [i, a] of aliasSteps.entries()) {
      const step = envelope.steps[i];
      assert.notEqual(step.error?.kind, 'unknown-command', `alias /${a.argv} tidak dikenali`);
      assert.notEqual(step.error?.kind, 'internal', `alias /${a.argv}: ${step.error?.message}`);
      assert.equal(step.command, a.canonical, `alias /${a.argv} harus meresolusi ke /${a.canonical}`);
      assert.ok(hasPayload(step), `alias /${a.argv}: KOSONG`);
    }
  });

  test('alias /exit (quit, q) menandai exit dan kode keluar 0', async () => {
    for (const alias of ['quit', 'q']) {
      const env = makeEnv(`exit-${alias}`);
      const run = await cli([alias, '--json', '--home', env.home, '--data', env.deck]);
      assert.equal(run.code, 0, run.stderr);
      const step = parseEnvelope(run, alias).steps[0];
      assert.equal(step.command, 'exit');
      assert.equal(step.exit, true);
    }
  });

  test('/patterns <id> menampilkan detail untuk setiap pola (rumus, penjelasan, contoh)', async () => {
    const commands = await listCommands();
    const ids = commands.filter((c) => c.path[0] === 'patterns' && c.path.length === 2).map((c) => c.path[1]);
    assert.equal(ids.length, PATTERN_COUNT);
    const env = makeEnv('patterns');
    const { envelope, text } = await runScript(
      env,
      ids.map((id) => `/patterns ${id}`),
      { text: true },
    );
    for (const [i, id] of ids.entries()) {
      const step = envelope.steps[i];
      assert.equal(step.ok, true, `/patterns ${id}: ${JSON.stringify(step.error)}`);
      const pattern = step.view?.pattern as JsonObject;
      assert.equal(pattern.id, id);
      assert.ok(String(pattern.formula).length > 0, `/patterns ${id}: formula kosong`);
      assert.ok(String(pattern.explanation).length > 0, `/patterns ${id}: penjelasan kosong`);
      assert.ok(pattern.examples.length > 0, `/patterns ${id}: contoh kosong`);
    }
    const blocks = textBlocks(text?.stdout ?? '');
    assert.equal(blocks.length, ids.length);
    for (const b of blocks) assert.notEqual(b.body, '', `${b.header}: teks KOSONG`);
  });

  test('/patterns <id-salah> gagal dengan pesan, bukan kosong', async () => {
    const env = makeEnv('patterns-bad');
    const { envelope } = await runScript(env, ['/patterns tidak-ada']);
    const step = envelope.steps[0];
    assert.ok(hasPayload(step));
    assert.notEqual(step.error?.kind, 'internal');
  });
});

describe('e2e statis: kombinasi quiz mode dan arah', { concurrency: CONCURRENCY }, () => {
  const modes = ['type', 'choice', 'flash'] as const;
  const directions = ['id-ja', 'ja-id', 'mixed'] as const;
  for (const mode of modes) {
    for (const dir of directions) {
      test(`/quiz -m ${mode} -d ${dir} --auto correct selesai dan semua soal benar`, async () => {
        const env = makeEnv(`quiz-${mode}-${dir}`);
        const { envelope, text } = await runScript(env, [`/quiz all -m ${mode} -d ${dir} -n 5 --auto correct`], { text: true });
        const step = envelope.steps[0];
        assert.equal(step.ok, true, JSON.stringify(step.error));
        assert.equal(step.session?.status, 'finished');
        assert.equal(questionsOf(step).length, 5);
        assert.equal(resultsOf(step).length, 5);
        assert.equal(
          (step.session?.summary as unknown as Record<string, number>).correct,
          5,
          `mode ${mode}/${dir}: ${JSON.stringify(step.session?.summary)}`,
        );
        for (const q of questionsOf(step)) {
          assert.ok((q.answers as string[]).length > 0, 'soal tanpa kunci jawaban');
          assert.ok(String(q.prompt).length > 0, 'soal tanpa prompt');
          if (mode === 'choice') assert.equal((q.choices as string[]).length, 4);
        }
        assert.ok(textBlocks(text?.stdout ?? '')[0].body.includes('Ringkasan'), 'teks quiz harus memuat ringkasan');
      });
    }
  }
});

describe('e2e statis: spesifikasi pelajaran quiz', { concurrency: CONCURRENCY }, () => {
  const lessonSpecs: Array<[string, number[]]> = [
    ['1', [1]],
    ['2', [2]],
    ['1-2', [1, 2]],
    ['1,2', [1, 2]],
    ['all', [1, 2]],
  ];
  for (const [spec, expected] of lessonSpecs) {
    test(`/quiz ${spec} hanya mengambil soal dari pelajaran ${expected.join(',')}`, async () => {
      const env = makeEnv(`quiz-lesson-${spec}`);
      const { envelope } = await runScript(env, [`/quiz ${spec} -n 12 --auto correct`]);
      const step = envelope.steps[0];
      assert.equal(step.ok, true, JSON.stringify(step.error));
      assert.ok(questionsOf(step).length > 0, `/quiz ${spec}: tidak ada soal`);
      const lessons = new Set(questionsOf(step).flatMap((q) => q.lessons as number[]));
      assert.deepEqual([...lessons].sort(), [...expected].sort());
    });
  }
});

describe('e2e statis: flag quiz dan weak words', { concurrency: CONCURRENCY }, () => {
  test('/quiz -l, --no-shuffle, --no-typo, --no-hints diteruskan ke config sesi', async () => {
    const env = makeEnv('quiz-flags');
    const { envelope } = await runScript(env, ['/quiz -l 2 -n 3 --no-shuffle --no-typo --no-hints --auto correct']);
    const step = envelope.steps[0];
    assert.equal(step.ok, true, JSON.stringify(step.error));
    const config = step.session?.config as JsonObject;
    assert.equal(config.shuffle, false);
    assert.equal(config.typo, false);
    assert.equal(config.hints, false);
    assert.deepEqual([...new Set(questionsOf(step).flatMap((q) => q.lessons as number[]))], [2]);
  });

  test('/quiz --weak hanya memuat kata yang pernah salah; tanpa kata lemah gagal dengan pesan', async () => {
    const env = makeEnv('quiz-weak');
    const { envelope } = await runScript(env, ['/quiz --weak --auto correct', WRONG_QUIZ, '/quiz --weak --auto correct']);
    assert.equal(envelope.steps[0].ok, false);
    assert.ok(hasPayload(envelope.steps[0]), '/quiz --weak tanpa kata lemah tidak boleh kosong');
    assert.equal(envelope.steps[0].error?.kind, 'usage');
    const wrongPrompts = new Set(questionsOf(envelope.steps[1]).map((q) => q.prompt));
    const weak = envelope.steps[2];
    assert.equal(weak.ok, true, JSON.stringify(weak.error));
    assert.equal(questionsOf(weak).length, 4);
    for (const q of questionsOf(weak)) assert.ok(wrongPrompts.has(q.prompt), `soal --weak "${q.prompt}" bukan kata yang salah`);
  });
});

describe('e2e statis: translate dengan auto cycle', { concurrency: CONCURRENCY }, () => {
  for (const dir of ['id-ja', 'ja-id'] as const) {
    test(`/translate ${dir} --auto cycle menghasilkan nilai bervariasi dan tersimpan di /gstats`, async () => {
      const env = makeEnv(`translate-${dir}`);
      const { envelope } = await runScript(env, [`/translate ${dir} 4 --auto cycle`, '/gstats']);
      const step = envelope.steps[0];
      assert.equal(step.ok, true, JSON.stringify(step.error));
      const items = step.session?.items as Array<{ grade?: { verdict?: string } }>;
      assert.equal(items.length, 4);
      assert.ok(
        new Set(items.map((i) => i.grade?.verdict)).size > 1,
        `--auto cycle harus bervariasi: ${items.map((i) => i.grade?.verdict)}`,
      );
      assert.ok((envelope.steps[1].view?.patterns as unknown[]).length > 0);
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────────────
// Kontrol di dalam sesi (build/quiz): aksi tidak boleh menghasilkan notice palsu
// ──────────────────────────────────────────────────────────────────────────────────────

describe('e2e statis: kontrol di dalam sesi', { concurrency: CONCURRENCY }, () => {
  const eventsOf = (s: StepResult, i = 0) => ((s.session?.items as JsonObject[])[i].events as JsonObject[]) ?? [];

  test('/build: token aksi h/u/c/s tidak ikut dianggap potongan ("Potongan \'h\' tidak ada")', async () => {
    const env = makeEnv('build-actions');
    const { envelope } = await runScript(env, [
      { command: '/build n-wa-n-desu 1', answers: ['h'] },
      { command: '/build n-wa-n-desu 1', answers: ['1 u'] },
      { command: '/build n-wa-n-desu 1', answers: ['1 c'] },
      { command: '/build n-wa-n-desu 1', answers: ['s'] },
    ]);
    const spurious = /Potongan '.*' tidak ada/;
    const types = envelope.steps.map((s) => eventsOf(s).map((e) => e.type));
    assert.ok(types[0].includes('hint'), `h harus memberi hint: ${types[0]}`);
    assert.ok(types[1].includes('undo'), `u harus undo: ${types[1]}`);
    assert.ok(types[2].includes('clear'), `c harus clear: ${types[2]}`);
    assert.ok(types[3].includes('skip'), `s harus skip: ${types[3]}`);
    for (const s of envelope.steps) {
      for (const e of eventsOf(s)) assert.doesNotMatch(String(e.text ?? ''), spurious, `notice palsu: ${JSON.stringify(e)}`);
    }
    assert.equal(envelope.steps[3].session?.items[0].grade?.verdict, 'skipped');
  });

  test('/build: nomor potongan, teks potongan, dan urutan salah memberi verdict berbeda', async () => {
    const env = makeEnv('build-verdicts');
    const { envelope } = await runScript(env, [
      '/build n-wa-n-desu 1 --auto correct',
      '/build n-wa-n-desu 1 --auto wrong',
      '/build n-wa-n-desu 1 --auto close',
      '/build n-wa-n-desu 1 --auto skip',
    ]);
    const verdicts = envelope.steps.map((s) => s.session?.items[0].grade?.verdict);
    assert.deepEqual(verdicts, ['correct', 'wrong', 'close', 'skipped']);
  });

  test('/build tanpa --answer/--auto = preview (kunci jawaban ada, tidak ada yang tersimpan)', async () => {
    const env = makeEnv('build-preview');
    const { envelope } = await runScript(env, ['/build n-wa-n-desu 2', '/gstats']);
    const session = envelope.steps[0].session as { status: string; items: { expected: string }[] };
    assert.equal(session.status, 'preview');
    for (const item of session.items) assert.ok(String(item.expected).length > 0, 'preview harus menampilkan kunci');
    assert.equal(
      (envelope.steps[1].view as unknown as { mistakes: { total: number } }).mistakes.total,
      0,
      'preview tidak boleh mencatat kesalahan',
    );
  });

  test('/build dengan susunan belum lengkap berstatus incomplete dan memberi peringatan', async () => {
    const env = makeEnv('build-incomplete');
    const { envelope } = await runScript(env, [{ command: '/build n-wa-n-desu 2', answers: ['1'] }]);
    const step = envelope.steps[0];
    assert.equal(step.session?.status, 'incomplete');
    assert.match(step.logs.join('\n'), /susunan belum lengkap/);
  });

  test('quiz: :hint :skip :pause :resume :stop bekerja di dalam sesi dan tercatat sebagai event', async () => {
    const env = makeEnv('quiz-controls');
    const { envelope } = await runScript(env, [
      { command: '/quiz 1 -n 3', answers: [':hint', 'x', ':skip', ':pause', ':resume', '/stop'] },
      { command: '/quiz 1 -n 3 -m choice', answers: [':hint', '1', ':skip', ':stop'] },
    ]);
    const first = envelope.steps[0];
    assert.equal(first.ok, true, JSON.stringify(first.error));
    const kinds = (first.session?.events as JsonObject[]).map((e) => `${e.type}:${e.input ?? ''}`);
    for (const expected of ['command:hint', 'command:skip', 'command:pause', 'command:resume']) {
      assert.ok(kinds.includes(expected), `event ${expected} tidak ada: ${kinds}`);
    }
    assert.equal(first.session?.status, 'stopped');
    for (const e of (first.session?.events as JsonObject[]).filter((e) => e.type === 'command')) {
      assert.equal(e.error, null, `:${e.input} gagal di dalam quiz: ${e.error}`);
      assert.ok((e.logs as string[]).length > 0, `:${e.input} tidak memberi pesan (kosong)`);
    }
    assert.equal(envelope.steps[1].ok, true, JSON.stringify(envelope.steps[1].error));
  });

  test('quiz: jawaban kosong untuk mode flash (buka kunci) lalu y/n dihitung benar/salah', async () => {
    const env = makeEnv('quiz-flash');
    const { envelope } = await runScript(env, [{ command: '/quiz 1 -n 2 -m flash', answers: ['', 'y', '', 'n'] }]);
    const results = resultsOf(envelope.steps[0]);
    assert.deepEqual(
      results.map((r) => r.verdict),
      ['correct', 'wrong'],
    );
  });
});
