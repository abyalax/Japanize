import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseManifest, score } from '../src/index.js';
import { loadCatalog } from '../src/node.js';

const dir = fileURLToPath(new URL('../../../notes/Minna no Nihongo 1/Listening', import.meta.url));

test('scores answers and rejects a malformed answer key', () => {
  const questions = [
    { text: 'a', answer: true },
    { text: 'b', answer: false },
  ];
  assert.deepEqual(score(questions, [true]), { total: 2, answered: 1, correct: 1 });
  const bad = { version: 1, tracks: { t: { questions: [{ text: 'a', answer: 'o' }] } } };
  assert.throws(() => parseManifest(JSON.stringify(bad)), /questions/);
});

test('repo manifest: lessons run 1-25 in order and match the spoken headers', () => {
  const manifest = parseManifest(readFileSync(`${dir}/listening.json`, 'utf-8'));
  const { tracks } = loadCatalog(dir);
  assert.equal(tracks.length, 87);
  let previous = 1;
  for (const t of tracks) {
    const lesson = t.lesson ?? 0;
    assert.ok(lesson === previous || lesson === previous + 1, t.id);
    previous = lesson;
    const spoken = /^第(\d+)課/.exec(t.transcript ?? '')?.[1];
    if (spoken) assert.equal(lesson, Number(spoken), t.id);
    if (manifest.tracks[t.id].questions) assert.equal(t.section, 'exercise', t.id);
  }
  assert.equal(previous, 25);
});
