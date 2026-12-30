import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Case } from '.';
import { WRONG_QUIZ } from './quiz-case';

export function backupCases(): Case[] {
  return [
    {
      path: 'backup',
      build: (env) => ({ setup: [WRONG_QUIZ], run: `/backup ${join(env.tmp, 'bak')}` }),
      expect: {
        log: /Database disalin ke: .+\.db/,
        check: (_s, _a, env) => {
          const files = readdirSync(join(env.tmp, 'bak'));
          assert.ok(files.length >= 1, 'file backup tidak ada');
          for (const file of files) assert.match(file, /^japanize-.+\.db$/);
        },
      },
    },
    {
      path: 'export',
      build: (env) => ({ setup: [WRONG_QUIZ, '/build n-wa-n-desu 1 --auto wrong'], run: `/export ${join(env.tmp, 'exp')}` }),
      expect: {
        log: /Diekspor ke .+: 4 statistik kata, 1 statistik grammar, 1 sesi quiz, 1 kesalahan grammar/,
        check: (_s, _a, env) => {
          const files = readdirSync(join(env.tmp, 'exp'));
          for (const name of ['manifest.json', 'word-stats.csv', 'grammar-stats.csv', 'quiz-sessions.json', 'settings.json']) {
            assert.ok(files.includes(name), `export harus menulis ${name} (ada: ${files.join(', ')})`);
          }
        },
      },
    },
    {
      path: 'import-progress',
      build: async (env) => {
        const exp = join(env.tmp, 'exp');
        return { setup: [WRONG_QUIZ, `/export ${exp}`, '/reset-stats'], run: `/import-progress ${exp}`, after: ['/stats'] };
      },
      expect: {
        log: /./,
        check: (_s, after) => assert.equal(after[0].view?.totals.answers, 4, 'progres harus kembali setelah /import-progress'),
      },
    },
    {
      path: 'restore',
      build: async (env) => {
        const bak = join(env.tmp, 'bak');
        const made = await env.cli(['backup', bak, '--json']);
        assert.equal(made.code, 0, made.stderr);
        const file = join(bak, readdirSync(bak)[0]);
        return { setup: [WRONG_QUIZ], run: `/restore ${file}`, after: ['/history'] };
      },
      expect: {
        log: /./,
        check: (_s, after) =>
          assert.equal(
            (after[0].view?.sessions as unknown[]).length,
            0,
            'setelah /restore riwayat harus kembali ke kondisi backup (kosong)',
          ),
      },
    },
  ];
}
