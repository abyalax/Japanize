import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildLibrary } from '../src/index.js';

const name = (n: string) => `minna_shokyu_1_${n}.mp3`;
const text = (n: string, body: string) => [`minna_shokyu_1_${n}.kanji.txt`, body] as const;

test('pelajaran dan bagian dibaca dari judul di transkrip', () => {
  const { tracks } = buildLibrary(
    ['001', '002', '003', '004'].map(name),
    new Map([text('001', '第1課 会話'), text('002', '第十二課 問題\n1番'), text('003', '2番'), text('004', '第二十五課 会話')]),
  );
  assert.deepEqual(
    tracks.map((t) => [t.lesson, t.section, t.title?.id]),
    [
      [1, 'conversation', 'Percakapan'],
      [12, 'exercise', 'Soal 1'],
      [12, 'exercise', 'Soal 2'],
      [25, 'conversation', 'Percakapan'],
    ],
  );
});

test('nomor yang hilang memutus rantai; listening.json diutamakan', () => {
  const { tracks } = buildLibrary(
    ['001', '003'].map(name),
    new Map([text('001', '第1課 問題'), text('003', '3番')]),
    JSON.stringify({ version: 1, tracks: { minna_shokyu_1_001: { lesson: 7 } } }),
  );
  assert.equal(tracks[0].lesson, 7);
  assert.equal(tracks[1].lesson, undefined);
});
