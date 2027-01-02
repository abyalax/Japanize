import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY, FIXTURE_WORDS } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: words summary', { concurrency: CONCURRENCY }, () => {
  test('/words tanpa argumen menampilkan ringkasan pelajaran', async () => {
    const env = makeEnv('words-summary');
    const { envelope } = await runScript(env, [`/data ${env.deck}`, '/words'], { text: false });
    const step = envelope.steps[1];
    assert.equal(step.ok, true, JSON.stringify(step.error));
    assert.ok(step.view?.lessons !== undefined, 'view.lessons harus ada untuk ringkasan pelajaran');
    assert.equal(step.view?.lesson, null, 'lesson harus null untuk ringkasan');
  });
});

describe('e2e statis: words all', { concurrency: CONCURRENCY }, () => {
  test('/words all menampilkan semua kata dari semua pelajaran', async () => {
    const env = makeEnv('words-all');
    const { envelope } = await runScript(env, [`/data ${env.deck}`, '/words all'], { text: false });
    const step = envelope.steps[1];
    assert.equal(step.ok, true, JSON.stringify(step.error));
    assert.ok(step.view?.count !== undefined, 'view.count harus ada');
    assert.ok(step.view?.count > 0, 'harus ada kata yang ditampilkan');

    assert.equal(step.view?.count, FIXTURE_WORDS, `harus menampilkan ${FIXTURE_WORDS} kata`);
  });
});
