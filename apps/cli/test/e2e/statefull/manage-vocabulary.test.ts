import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY, FIXTURE_WORDS } from '../index.js';
import { hasPayload, makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: vocabulary add', { concurrency: CONCURRENCY }, () => {
  test('/add menambahkan kata baru dan /words memperbarui jumlah', async () => {
    const env = makeEnv('crud-add');
    const { envelope } = await runScript(env, ['/add 1 kuruma | mobil kecil', '/words 1']);
    assert.match(envelope.steps[0].logs.join('\n'), /Ditambahkan: .*くるま = mobil kecil.*romaji → kana/);
    assert.equal(envelope.steps[1].view?.count, FIXTURE_WORDS + 1);
  });
});

describe('e2e statis: vocabulary search added word', { concurrency: CONCURRENCY }, () => {
  test('kata baru dapat dicari dengan romaji, katakana, hiragana, dan arti', async () => {
    const env = makeEnv('crud-search');

    const { envelope } = await runScript(env, [
      '/add 1 kuruma | mobil kecil',
      '/search kuruma',
      '/search クルマ',
      '/search くるま',
      '/search mobil kecil',
    ]);

    for (const step of envelope.steps.slice(1)) {
      assert.match(step.logs.join('\n'), /Ditemukan 1 kata/, `${step.input} harus menemukan kata baru`);
    }
  });
});

describe('e2e statis: vocabulary edit', { concurrency: CONCURRENCY }, () => {
  test('/edit mengganti kata lama dengan kata baru', async () => {
    const env = makeEnv('crud-edit');

    const { envelope } = await runScript(env, [
      '/add 1 kuruma | mobil kecil',
      '/edit 1 41 densha | kereta',
      '/search kuruma',
      '/search densha',
    ]);

    assert.match(envelope.steps[1].logs.join('\n'), /Diubah: .*でんしゃ = kereta/);
    assert.match(envelope.steps[2].logs.join('\n'), /Tidak ditemukan/);
    assert.match(envelope.steps[3].logs.join('\n'), /Ditemukan 1 kata/);
  });
});

describe('e2e statis: vocabulary remove', { concurrency: CONCURRENCY }, () => {
  test('/rm menghapus kata dan memperbarui jumlah vocabulary', async () => {
    const env = makeEnv('crud-remove');
    const { envelope } = await runScript(env, [
      '/add 1 kuruma | mobil kecil',
      '/edit 1 41 densha | kereta',
      '/rm 1 41',
      '/search densha',
      '/words 1',
    ]);
    assert.match(envelope.steps[2].logs.join('\n'), /Dihapus/);
    assert.match(envelope.steps[3].logs.join('\n'), /Tidak ditemukan/);
    assert.equal(envelope.steps[4].view?.count, FIXTURE_WORDS);
  });
});

describe('e2e statis: vocabulary CRUD validation', { concurrency: CONCURRENCY }, () => {
  test('/add, /edit, dan /rm menolak input tidak valid dengan pesan', async () => {
    const env = makeEnv('crud-errors');

    const { envelope } = await runScript(env, [
      '/edit 1 1 baru | baru',
      '/rm 1 1',
      '/add 2 tanpa pemisah',
      '/add x a | b',
      '/rm 2 99',
    ]);

    for (const step of envelope.steps) {
      assert.equal(step.ok, false, `${step.input} seharusnya ditolak`);
      assert.equal(step.error?.kind, 'usage', `${step.input}: ${JSON.stringify(step.error)}`);
      assert.ok(step.error?.message, `${step.input}: pesan galat kosong`);
    }
  });

  test('/words dengan lesson yang tidak ada mengembalikan view not found', async () => {
    const env = makeEnv('crud-missing-lesson');
    const { envelope } = await runScript(env, ['/words 99']);
    const step = envelope.steps[0];
    assert.ok(hasPayload(step), '/words 99 tidak boleh kosong');
    assert.equal(step.view?.found, false);
  });
});
