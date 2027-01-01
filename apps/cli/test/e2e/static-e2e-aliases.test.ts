/**
 * E2E jalur statis (`japanize run`) lewat PROSES SUNGGUHAN:
 * alias, pola grammar, kombinasi quiz, dan kontrol sesi.
 *
 * Infrastruktur bersama ada di support/static-e2e-harness.ts.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { JsonObject, StepResult } from './cases/index.js';
import { questionsOf, WRONG_QUIZ } from './cases/quiz-case.js';
import { CONCURRENCY, PATTERN_COUNT, resultsOf } from './index.js';
import { cli, hasPayload, listCommands, logRun, makeEnv, parseEnvelope, runScript, textBlocks } from './static-e2e-harness.js';

// ─────────────────────────────────────────────────────────────────────────────
// Alias
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: alias command', { concurrency: CONCURRENCY }, () => {
  test('setiap alias meresolusi ke command kanonik yang sama', async () => {
    const commands = await listCommands();
    const aliasSteps: Array<{
      alias: string;
      canonical: string;
      argv: string;
    }> = [];

    for (const command of commands) {
      for (const alias of command.aliases) {
        if (command.path.join(' ') === 'exit') continue;

        aliasSteps.push({
          alias,
          canonical: command.path.join(' '),
          argv: [...command.path.slice(0, -1), alias].join(' '),
        });
      }
    }

    assert.ok(aliasSteps.length > 20, `hanya ${aliasSteps.length} alias ditemukan`);

    const env = makeEnv('alias');
    const { json, envelope } = await runScript(
      env,
      aliasSteps.map((item) => `/${item.argv}`),
    );

    logRun('alias', 'json', json, { aliases: aliasSteps.length });

    assert.equal(envelope.steps.length, aliasSteps.length);

    for (const [index, alias] of aliasSteps.entries()) {
      const step = envelope.steps[index];

      assert.notEqual(step.error?.kind, 'unknown-command', `alias /${alias.argv} tidak dikenali`);
      assert.notEqual(step.error?.kind, 'internal', `alias /${alias.argv}: ${step.error?.message}`);
      assert.equal(step.command, alias.canonical, `alias /${alias.argv} harus meresolusi ke /${alias.canonical}`);
      assert.ok(hasPayload(step), `alias /${alias.argv}: KOSONG`);
    }
  });
});

describe('e2e statis: alias exit', { concurrency: CONCURRENCY }, () => {
  test('alias quit dan q menandai exit dengan kode keluar 0', async () => {
    for (const alias of ['quit', 'q']) {
      const env = makeEnv(`exit-${alias}`);
      const result = await cli([alias, '--json', '--home', env.home, '--data', env.deck]);

      assert.equal(result.code, 0, result.stderr);

      const step = parseEnvelope(result, alias).steps[0];

      assert.equal(step.command, 'exit');
      assert.equal(step.exit, true);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Grammar patterns
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: pattern detail', { concurrency: CONCURRENCY }, () => {
  test('/patterns <id> menampilkan rumus, penjelasan, dan contoh', async () => {
    const commands = await listCommands();
    const ids = commands
      .filter((command) => command.path[0] === 'patterns' && command.path.length === 2)
      .map((command) => command.path[1]);

    assert.equal(ids.length, PATTERN_COUNT);

    const env = makeEnv('patterns');
    const { envelope, text } = await runScript(
      env,
      ids.map((id) => `/patterns ${id}`),
      { text: true },
    );

    for (const [index, id] of ids.entries()) {
      const step = envelope.steps[index];

      assert.equal(step.ok, true, `/patterns ${id}: ${JSON.stringify(step.error)}`);

      const pattern = step.view?.pattern as JsonObject;

      assert.equal(pattern.id, id);
      assert.ok(String(pattern.formula).length > 0, `/patterns ${id}: formula kosong`);
      assert.ok(String(pattern.explanation).length > 0, `/patterns ${id}: penjelasan kosong`);
      assert.ok(pattern.examples.length > 0, `/patterns ${id}: contoh kosong`);
    }

    const blocks = textBlocks(text?.stdout ?? '');

    assert.equal(blocks.length, ids.length);

    for (const block of blocks) {
      assert.notEqual(block.body, '', `${block.header}: teks KOSONG`);
    }
  });
});

describe('e2e statis: pattern tidak valid', { concurrency: CONCURRENCY }, () => {
  test('/patterns <id-salah> gagal dengan pesan, bukan output kosong', async () => {
    const env = makeEnv('patterns-bad');
    const { envelope } = await runScript(env, ['/patterns tidak-ada']);

    const step = envelope.steps[0];

    assert.ok(hasPayload(step));
    assert.notEqual(step.error?.kind, 'internal');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Quiz mode dan direction
// ─────────────────────────────────────────────────────────────────────────────

const modes = ['type', 'choice', 'flash'] as const;
const directions = ['id-ja', 'ja-id', 'mixed'] as const;

for (const mode of modes) {
  for (const direction of directions) {
    describe(`e2e statis: quiz mode=${mode} direction=${direction}`, {
      concurrency: CONCURRENCY,
    }, () => {
      test('quiz selesai dengan semua soal benar', async () => {
        const env = makeEnv(`quiz-${mode}-${direction}`);

        const { envelope, text } = await runScript(env, [`/quiz all -m ${mode} -d ${direction} -n 5 --auto correct`], {
          text: true,
        });

        const step = envelope.steps[0];

        assert.equal(step.ok, true, JSON.stringify(step.error));
        assert.equal(step.session?.status, 'finished');
        assert.equal(questionsOf(step).length, 5);
        assert.equal(resultsOf(step).length, 5);

        assert.equal(
          (step.session?.summary as unknown as Record<string, number>).correct,
          5,
          `mode ${mode}/${direction}: ${JSON.stringify(step.session?.summary)}`,
        );

        for (const question of questionsOf(step)) {
          assert.ok((question.answers as string[]).length > 0, 'soal tanpa kunci jawaban');
          assert.ok(String(question.prompt).length > 0, 'soal tanpa prompt');

          if (mode === 'choice') {
            assert.equal((question.choices as string[]).length, 4);
          }
        }

        assert.ok(textBlocks(text?.stdout ?? '')[0].body.includes('Ringkasan'), 'teks quiz harus memuat ringkasan');
      });
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Quiz lesson specification
// ─────────────────────────────────────────────────────────────────────────────

const lessonSpecs: Array<[string, number[]]> = [
  ['1', [1]],
  ['2', [2]],
  ['1-2', [1, 2]],
  ['1,2', [1, 2]],
  ['all', [1, 2]],
];

for (const [spec, expected] of lessonSpecs) {
  describe(`e2e statis: quiz lesson ${spec}`, { concurrency: CONCURRENCY }, () => {
    test(`hanya mengambil soal dari pelajaran ${expected.join(', ')}`, async () => {
      const env = makeEnv(`quiz-lesson-${spec}`);

      const { envelope } = await runScript(env, [`/quiz ${spec} -n 12 --auto correct`]);

      const step = envelope.steps[0];

      assert.equal(step.ok, true, JSON.stringify(step.error));
      assert.ok(questionsOf(step).length > 0, `/quiz ${spec}: tidak ada soal`);

      const lessons = new Set(questionsOf(step).flatMap((question) => question.lessons as number[]));

      assert.deepEqual([...lessons].sort(), [...expected].sort());
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Quiz flags
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: quiz flags', { concurrency: CONCURRENCY }, () => {
  test('--no-shuffle, --no-typo, dan --no-hints diteruskan ke config sesi', async () => {
    const env = makeEnv('quiz-flags');

    const { envelope } = await runScript(env, ['/quiz -l 2 -n 3 --no-shuffle --no-typo --no-hints --auto correct']);

    const step = envelope.steps[0];

    assert.equal(step.ok, true, JSON.stringify(step.error));

    const config = step.session?.config as JsonObject;

    assert.equal(config.shuffle, false);
    assert.equal(config.typo, false);
    assert.equal(config.hints, false);

    assert.deepEqual([...new Set(questionsOf(step).flatMap((question) => question.lessons as number[]))], [2]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Weak words
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: quiz weak words', { concurrency: CONCURRENCY }, () => {
  test('--weak tanpa kata lemah gagal dengan pesan', async () => {
    const env = makeEnv('quiz-weak-empty');

    const { envelope } = await runScript(env, ['/quiz --weak --auto correct']);

    const step = envelope.steps[0];

    assert.equal(step.ok, false);
    assert.ok(hasPayload(step), '/quiz --weak tidak boleh kosong');
    assert.equal(step.error?.kind, 'usage');
  });

  test('--weak hanya memuat kata yang pernah dijawab salah', async () => {
    const env = makeEnv('quiz-weak');

    const { envelope } = await runScript(env, ['/quiz --weak --auto correct', WRONG_QUIZ, '/quiz --weak --auto correct']);

    const wrongPrompts = new Set(questionsOf(envelope.steps[1]).map((question) => question.prompt));

    const weak = envelope.steps[2];

    assert.equal(weak.ok, true, JSON.stringify(weak.error));
    assert.equal(questionsOf(weak).length, 4);

    for (const question of questionsOf(weak)) {
      assert.ok(wrongPrompts.has(question.prompt), `soal --weak "${question.prompt}" bukan kata yang salah`);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Translate auto cycle
// ─────────────────────────────────────────────────────────────────────────────

for (const direction of ['id-ja', 'ja-id'] as const) {
  describe(`e2e statis: translate auto cycle ${direction}`, {
    concurrency: CONCURRENCY,
  }, () => {
    test('menghasilkan verdict bervariasi dan tersimpan di /gstats', async () => {
      const env = makeEnv(`translate-${direction}`);

      const { envelope } = await runScript(env, [`/translate ${direction} 4 --auto cycle`, '/gstats']);

      const step = envelope.steps[0];

      assert.equal(step.ok, true, JSON.stringify(step.error));

      const items = step.session?.items as Array<{
        grade?: { verdict?: string };
      }>;

      assert.equal(items.length, 4);

      assert.ok(
        new Set(items.map((item) => item.grade?.verdict)).size > 1,
        `--auto cycle harus bervariasi: ${items.map((item) => item.grade?.verdict)}`,
      );

      assert.ok((envelope.steps[1].view?.patterns as unknown[]).length > 0);
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Build session actions
// ─────────────────────────────────────────────────────────────────────────────

const eventsOf = (step: StepResult, index = 0) => ((step.session?.items as JsonObject[])[index].events as JsonObject[]) ?? [];

describe('e2e statis: build action tokens', { concurrency: CONCURRENCY }, () => {
  test('token h/u/c/s menjalankan aksi tanpa notice potongan palsu', async () => {
    const env = makeEnv('build-actions');

    const { envelope } = await runScript(env, [
      { command: '/build n-wa-n-desu 1', answers: ['h'] },
      { command: '/build n-wa-n-desu 1', answers: ['1 u'] },
      { command: '/build n-wa-n-desu 1', answers: ['1 c'] },
      { command: '/build n-wa-n-desu 1', answers: ['s'] },
    ]);

    const spurious = /Potongan '.*' tidak ada/;

    const types = envelope.steps.map((step) => eventsOf(step).map((event) => event.type));

    assert.ok(types[0].includes('hint'), `h harus memberi hint: ${types[0]}`);
    assert.ok(types[1].includes('undo'), `u harus undo: ${types[1]}`);
    assert.ok(types[2].includes('clear'), `c harus clear: ${types[2]}`);
    assert.ok(types[3].includes('skip'), `s harus skip: ${types[3]}`);

    for (const step of envelope.steps) {
      for (const event of eventsOf(step)) {
        assert.doesNotMatch(String(event.text ?? ''), spurious, `notice palsu: ${JSON.stringify(event)}`);
      }
    }

    assert.equal(envelope.steps[3].session?.items[0].grade?.verdict, 'skipped');
  });
});

describe('e2e statis: build verdicts', { concurrency: CONCURRENCY }, () => {
  test('--auto correct/wrong/close/skip menghasilkan verdict yang sesuai', async () => {
    const env = makeEnv('build-verdicts');

    const { envelope } = await runScript(env, [
      '/build n-wa-n-desu 1 --auto correct',
      '/build n-wa-n-desu 1 --auto wrong',
      '/build n-wa-n-desu 1 --auto close',
      '/build n-wa-n-desu 1 --auto skip',
    ]);

    const verdicts = envelope.steps.map((step) => step.session?.items[0].grade?.verdict);

    assert.deepEqual(verdicts, ['correct', 'wrong', 'close', 'skipped']);
  });
});

describe('e2e statis: build preview', { concurrency: CONCURRENCY }, () => {
  test('tanpa --answer/--auto menghasilkan preview tanpa menyimpan kesalahan', async () => {
    const env = makeEnv('build-preview');

    const { envelope } = await runScript(env, ['/build n-wa-n-desu 2', '/gstats']);

    const session = envelope.steps[0].session as {
      status: string;
      items: { expected: string }[];
    };

    assert.equal(session.status, 'preview');

    for (const item of session.items) {
      assert.ok(String(item.expected).length > 0, 'preview harus menampilkan kunci');
    }

    assert.equal(
      (
        envelope.steps[1].view as unknown as {
          mistakes: { total: number };
        }
      ).mistakes.total,
      0,
      'preview tidak boleh mencatat kesalahan',
    );
  });
});

describe('e2e statis: build incomplete', { concurrency: CONCURRENCY }, () => {
  test('susunan belum lengkap berstatus incomplete dan memberi peringatan', async () => {
    const env = makeEnv('build-incomplete');

    const { envelope } = await runScript(env, [
      {
        command: '/build n-wa-n-desu 2',
        answers: ['1'],
      },
    ]);

    const step = envelope.steps[0];

    assert.equal(step.session?.status, 'incomplete');
    assert.match(step.logs.join('\n'), /susunan belum lengkap/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Quiz session controls
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: quiz session controls', { concurrency: CONCURRENCY }, () => {
  test(':hint, :skip, :pause, :resume, dan :stop tercatat sebagai event', async () => {
    const env = makeEnv('quiz-controls');

    const { envelope } = await runScript(env, [
      {
        command: '/quiz 1 -n 3',
        answers: [':hint', 'x', ':skip', ':pause', ':resume', '/stop'],
      },
      {
        command: '/quiz 1 -n 3 -m choice',
        answers: [':hint', '1', ':skip', ':stop'],
      },
    ]);

    const first = envelope.steps[0];

    assert.equal(first.ok, true, JSON.stringify(first.error));

    const kinds = (first.session?.events as JsonObject[]).map((event) => `${event.type}:${event.input ?? ''}`);

    for (const expected of ['command:hint', 'command:skip', 'command:pause', 'command:resume']) {
      assert.ok(kinds.includes(expected), `event ${expected} tidak ada: ${kinds}`);
    }

    assert.equal(first.session?.status, 'stopped');

    for (const event of (first.session?.events as JsonObject[]).filter((item) => item.type === 'command')) {
      assert.equal(event.error, null, `:${event.input} gagal di dalam quiz: ${event.error}`);
      assert.ok((event.logs as string[]).length > 0, `:${event.input} tidak memberi pesan (kosong)`);
    }

    assert.equal(envelope.steps[1].ok, true, JSON.stringify(envelope.steps[1].error));
  });
});

describe('e2e statis: quiz flash answers', { concurrency: CONCURRENCY }, () => {
  test('jawaban kosong membuka kunci lalu y/n dihitung benar/salah', async () => {
    const env = makeEnv('quiz-flash');

    const { envelope } = await runScript(env, [
      {
        command: '/quiz 1 -n 2 -m flash',
        answers: ['', 'y', '', 'n'],
      },
    ]);

    const results = resultsOf(envelope.steps[0]);

    assert.deepEqual(
      results.map((result) => result.verdict),
      ['correct', 'wrong'],
    );
  });
});
