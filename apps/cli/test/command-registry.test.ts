/**
 * Tes struktur registry perintah CLI sungguhan (apps/cli/src/command/registry.ts): daftar perintah
 * teratas yang benar-benar terdaftar oleh setiap registerXCommands(), subperintah bersarang
 * (/set, /patterns, /build), alias, grup, dan visibilitas lewat filter `when`.
 *
 * Berbeda dari registry-tree.test.ts, yang menguji mekanisme CommandRegistry generik lewat pohon
 * contoh buatan sendiri — tes ini memakai `registry` asli yang dipakai aplikasi, tanpa memanggil
 * handler (tidak perlu database/Ink), jadi ctx tiruan cukup berisi `currentScreen`.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CommandUsageError, GROUP_ORDER } from '@japanize/shared';
import { type CliCtx, registry, type Screen } from '../src/commands';
import { bundledGrammar } from '../src/shared/lib/grammar';

/** ctx tiruan: filter `when` perintah hanya membaca `ctx.currentScreen` (lihat shared/guards.ts). */
function makeCtx(currentScreen: Screen): CliCtx {
  return { currentScreen } as unknown as CliCtx;
}

const SET_KEYS = [
  'dataDir',
  'direction',
  'lessons',
  'mode',
  'count',
  'shuffle',
  'typo',
  'hints',
  'strict',
  'choices',
  'timer',
  'sound',
  'audio',
  'hideRomaji',
  'locale',
  'theme',
];

/** subperintah /set = kunci Settings + identitas dashboard */
const SET_SUBCOMMANDS = [...SET_KEYS, 'name', 'handle'];

const TOP_LEVEL_SORTED = [
  'add',
  'backup',
  'build',
  'check',
  'clear',
  'count',
  'data',
  'direction',
  'due',
  'edit',
  'exit',
  'export',
  'gstats',
  'help',
  'hint',
  'history',
  'import',
  'import-progress',
  'kalimat',
  'kana',
  'kanaquiz',
  'kanji',
  'learn',
  'lessons',
  'level',
  'listening',
  'locale',
  'mode',
  'path',
  'patterns',
  'pause',
  'quiz',
  'reload',
  'reset-stats',
  'restore',
  'resume',
  'retry',
  'review',
  'rm',
  'search',
  'sentences',
  'set',
  'settings',
  'skip',
  'stats',
  'stop',
  'switch',
  'translate',
  'version',
  'weak',
  'welcome',
  'words',
];

test('semua perintah teratas dari tiap registerXCommands() terdaftar, tanpa kehilangan atau duplikat', () => {
  const names = registry.commands().map((c) => c.name);
  assert.deepEqual([...names].sort(), TOP_LEVEL_SORTED);
  assert.equal(new Set(names).size, names.length);
});

test('grup dan alias perintah teratas sesuai pendaftaran aslinya', () => {
  assert.deepEqual(registry.get(['quiz'])?.aliases, ['start', 'mulai']);
  assert.equal(registry.get(['quiz'])?.group, 'Quiz');
  assert.deepEqual(registry.get(['rm'])?.aliases, ['del', 'hapus']);
  assert.deepEqual(registry.get(['help'])?.aliases, ['?']);
  assert.deepEqual(registry.get(['exit'])?.aliases, ['quit', 'q']);
  assert.equal(registry.get(['gstats'])?.group, 'Grammar');
  assert.equal(registry.get(['settings'])?.group, 'Pengaturan');
  // 'exit' satu-satunya perintah teratas tanpa filter `when` (selalu terlihat, termasuk saat quiz berjalan).
  assert.equal(registry.get(['exit'])?.when, undefined);
});

test('perintah teratas terurut mengikuti GROUP_ORDER, lalu nama di dalam grup yang sama', () => {
  const groups = registry.commands().map((c) => c.group);
  const orderOf = new Map<string, number>(GROUP_ORDER.map((g, i) => [g, i]));
  const indices = groups.map((g) => orderOf.get(g) ?? Number.POSITIVE_INFINITY);
  for (let i = 1; i < indices.length; i++) {
    assert.ok(indices[i] >= indices[i - 1], `grup '${groups[i]}' muncul sebelum '${groups[i - 1]}' tidak sesuai GROUP_ORDER`);
  }
});

test('/set: satu subperintah nested per kunci pengaturan; grup tanpa subperintah menolak dijalankan', () => {
  const setCmd = registry.get(['set']);
  assert.ok(setCmd);
  assert.equal(setCmd.handler, undefined); // 'set' murni grup pengelompok
  assert.deepEqual(
    setCmd.subcommands.map((c) => c.name),
    SET_SUBCOMMANDS,
  );

  assert.throws(
    () => registry.resolve(['set']),
    (err: unknown) => {
      assert.ok(err instanceof CommandUsageError);
      assert.equal(err.usage, '/set <kunci> <nilai>');
      assert.deepEqual(err.subcommands, SET_SUBCOMMANDS);
      return true;
    },
  );

  const { command, args } = registry.resolve(['set', 'mode', 'type']);
  assert.equal(command.name, 'mode');
  assert.deepEqual(command.path, ['set', 'mode']);
  assert.deepEqual(args, ['type']);
});

test('/patterns: satu subperintah per pola di bundledGrammar(), bisa diresolve lewat id pola atau alias /pola', () => {
  const patternsCmd = registry.get(['patterns']);
  assert.ok(patternsCmd);
  assert.ok(patternsCmd.handler); // '/patterns' sendiri tetap bisa dijalankan (daftar/ detail pola)

  const expectedIds = bundledGrammar().map((p) => p.id);
  assert.deepEqual(
    patternsCmd.subcommands.map((c) => c.name),
    expectedIds,
  );

  const resolved = registry.resolve(['patterns', 'n-wa-n-desu']);
  assert.deepEqual(resolved.command.path, ['patterns', 'n-wa-n-desu']);
  assert.deepEqual(resolved.args, []);

  // alias top-level '/pola' menunjuk node yang sama, termasuk subperintahnya
  assert.equal(registry.get(['pola']), patternsCmd);
  assert.deepEqual(registry.resolve(['pola', 'n-wa-n-desu']).command.path, ['patterns', 'n-wa-n-desu']);
});

test('/build: subperintah kontrol (hint/skip/undo/clear) hanya terlihat saat layar build aktif', () => {
  const buildCmd = registry.get(['build']);
  assert.ok(buildCmd);
  assert.deepEqual(
    buildCmd.subcommands.map((c) => ({ name: c.name, aliases: c.aliases })),
    [
      { name: 'hint', aliases: ['petunjuk'] },
      { name: 'skip', aliases: ['lewati'] },
      { name: 'undo', aliases: [] },
      { name: 'clear', aliases: ['kosongkan'] },
    ],
  );

  for (const sub of buildCmd.subcommands) {
    assert.equal(registry.isVisible(sub, makeCtx('build')), true, `${sub.name} harus terlihat saat layar build`);
    assert.equal(registry.isVisible(sub, makeCtx('dashboard')), false, `${sub.name} harus tersembunyi di luar layar build`);
  }

  // '/build' sendiri memakai outsideQuiz: tersembunyi hanya saat quiz berjalan, bukan karena layar build.
  assert.equal(registry.isVisible(buildCmd, makeCtx('quiz')), false);
  assert.equal(registry.isVisible(buildCmd, makeCtx('dashboard')), true);
  assert.equal(registry.isVisible(buildCmd, makeCtx('build')), true);
});

test('alias di level teratas me-resolve ke node perintah yang sama persis', () => {
  const quizViaAlias = registry.resolve(['start']).command;
  const quizViaName = registry.resolve(['quiz']).command;
  assert.equal(quizViaAlias, quizViaName);

  const rmViaName = registry.resolve(['rm']).command;
  assert.equal(registry.resolve(['del']).command, rmViaName);
  assert.equal(registry.resolve(['hapus']).command, rmViaName);
});

test('perintah kontrol quiz hanya tampil selagi layar quiz aktif; sebaliknya untuk perintah outsideQuiz lainnya', () => {
  const duringQuiz = registry.filteredCommands(makeCtx('quiz')).map((c) => c.name);
  assert.deepEqual(duringQuiz, ['hint', 'pause', 'resume', 'skip', 'stop', 'exit']);

  const onDashboard = registry.filteredCommands(makeCtx('dashboard')).map((c) => c.name);
  assert.equal(onDashboard.length, TOP_LEVEL_SORTED.length - 5); // minus hint/pause/resume/skip/stop
  for (const quizOnlyName of ['hint', 'pause', 'resume', 'skip', 'stop']) {
    assert.ok(!onDashboard.includes(quizOnlyName), `${quizOnlyName} semestinya tersembunyi di dashboard`);
  }
  assert.ok(onDashboard.includes('exit'));
  assert.ok(onDashboard.includes('quiz'));
  assert.ok(onDashboard.includes('locale'));
});

test('all() memuat seluruh pohon: teratas + subperintah /set, /patterns, dan /build', () => {
  const expectedTotal = TOP_LEVEL_SORTED.length + SET_SUBCOMMANDS.length + bundledGrammar().length + 4 + 5 + 6 + 2; // /build (4), /set locale+theme options (5), /stats (6), plus 2 more nested
  assert.equal(registry.all().length, expectedTotal);
});
