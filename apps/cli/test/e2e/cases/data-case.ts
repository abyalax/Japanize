import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXTRA_CSV, FIXTURE_WORDS } from '..';
import type { Case } from '.';

export function dataCases(): Case[] {
  return [
    {
      path: 'add',
      build: () => ({ run: '/add 2 kuruma | mobil kecil', after: ['/words 2'] }),
      expect: {
        log: /Ditambahkan/,
        check: (_s, after) => {
          assert.equal(after[0].view?.count, 7);
          assert.match(JSON.stringify(after[0].view?.words), /mobil kecil/);
        },
      },
    },
    { path: 'check', build: () => ({ run: '/check' }), expect: { log: /Sinkronisasi data OK/ } },
    { path: 'data', build: () => ({ run: '/data' }), expect: { log: /Folder data: .+/ } },
    {
      path: 'edit',
      build: () => ({ setup: ['/add 2 kuruma | mobil kecil'], run: '/edit 2 7 densha | kereta', after: ['/words 2'] }),
      expect: {
        log: /Diubah/,
        check: (_s, after) => {
          assert.match(JSON.stringify(after[0].view?.words), /kereta/);
          assert.doesNotMatch(JSON.stringify(after[0].view?.words), /mobil kecil/);
        },
      },
    },
    {
      path: 'import',
      build: (env) => {
        const extra = join(env.tmp, 'extra');
        mkdirSync(extra, { recursive: true });
        writeFileSync(join(extra, 'kosakata.csv'), EXTRA_CSV);
        return { run: `/import ${extra}`, after: ['/words 7'] };
      },
      expect: {
        log: /Diimpor: 2 kata/,
        check: (_s, after) => assert.equal(after[0].view?.count, 2, 'kata hasil /import harus muncul di /words 7'),
      },
    },
    {
      path: 'lessons',
      build: () => ({ run: '/lessons' }),
      expect: { log: new RegExp(`2 pelajaran, ${FIXTURE_WORDS} kata`) },
    },
    { path: 'reload', build: () => ({ run: '/reload' }), expect: { log: /dimuat ulang/ } },
    {
      path: 'rm',
      build: () => ({ setup: ['/add 2 kuruma | mobil kecil'], run: '/rm 2 7', after: ['/words 2'] }),
      expect: { log: /Dihapus/, check: (_s, after) => assert.equal(after[0].view?.count, 6) },
    },
    {
      path: 'search',
      build: () => ({ run: '/search saya' }),
      expect: { log: /Ditemukan 1 kata.*\n.*わたし = saya/ },
    },
    {
      path: 'words',
      build: () => ({ run: '/words' }),
      expect: {
        view: 'words',
        screen: 'words',
        check: (s) => {
          assert.equal(s.view?.totalWords, FIXTURE_WORDS);
          assert.equal((s.view?.lessons as unknown[]).length, 2);
        },
      },
    },
  ];
}
