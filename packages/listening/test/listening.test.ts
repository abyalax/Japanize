import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  buildCatalog,
  createSession,
  currentTrack,
  filterTracks,
  markCompleted,
  parseManifest,
  reduce,
  summarize,
} from '../src/index.js';
import { loadCatalog, writeManifestTemplate } from '../src/node.js';

const names = ['minna_shokyu_1_010.mp3', 'minna_shokyu_1_002.mp3', 'minna_shokyu_1_001.mp3'];
const { tracks } = buildCatalog(names);

test('katalog urut nomor dan melaporkan file bermasalah', () => {
  assert.deepEqual(
    tracks.map((t) => t.number),
    [1, 2, 10],
  );
  const result = buildCatalog([...names, 'salinan/minna_shokyu_1_001.mp3', 'rekaman.mp3', 'catatan.md']);
  assert.equal(result.tracks.length, 3);
  assert.equal(result.warnings.length, 2);
});

test('manifest digabung, trek yang hilang diperingatkan', () => {
  const manifest = parseManifest(
    '{"version":1,"tracks":{"minna_shokyu_1_001":{"lesson":1,"section":"conversation"},"minna_shokyu_1_999":{}}}',
  );
  const result = buildCatalog(names, manifest);
  assert.equal(filterTracks(result.tracks, { lesson: 1, section: 'conversation' }).length, 1);
  assert.equal(result.warnings.length, 1);
});

test('manifest rusak ditolak dengan pesan jelas', () => {
  assert.throws(() => parseManifest('{'), /JSON/);
  assert.throws(() => parseManifest('{"version":1,"tracks":{"a":{"lesson":0}}}'), /lesson/);
  assert.throws(() => parseManifest('{"version":1,"tracks":{"a":{"section":"x"}}}'), /section/);
});

test('sesi: selesai, ulang satu, ulang semua', () => {
  let s = createSession(tracks);
  for (let i = 0; i < 3; i++) s = reduce(s, { type: 'ended' });
  assert.equal(currentTrack(s), null);

  const one = reduce(createSession(tracks, 'one'), { type: 'ended' });
  assert.deepEqual([one.index, one.playId], [0, 1]);

  assert.equal(reduce(createSession(tracks, 'all'), { type: 'prev' }).index, 2);
  assert.equal(reduce(createSession(tracks), { type: 'prev' }).index, 0);
  assert.equal(currentTrack(reduce(createSession([]), { type: 'next' })), null);
});

test('progres menghitung trek yang selesai', () => {
  const now = new Date('2027-01-01T00:00:00Z');
  const progress = markCompleted(markCompleted({}, tracks[0].id, now), tracks[0].id, now);
  assert.equal(progress[tracks[0].id].plays, 2);
  assert.deepEqual(summarize(tracks, progress), { total: 3, heard: 1 });
});

test('node: scan subfolder dan template tidak menimpa', () => {
  const dir = mkdtempSync(join(tmpdir(), 'listening-'));
  try {
    mkdirSync(join(dir, 'cd1'));
    writeFileSync(join(dir, 'cd1', names[0]), '');
    assert.equal(loadCatalog(dir).tracks[0].file, `cd1/${names[0]}`);
    const target = writeManifestTemplate(dir);
    assert.match(readFileSync(target, 'utf-8'), /"lesson": null/);
    assert.equal(loadCatalog(dir).tracks[0].lesson, undefined);
    assert.throws(() => writeManifestTemplate(dir), /sudah ada/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('daftar audio di docs (87 file) semuanya dikenali', () => {
  const readme = readFileSync(new URL('../../../apps/cli/docs/audio/README.md', import.meta.url), 'utf-8');
  const result = buildCatalog(readme.match(/minna_shokyu_1_\d+\.mp3/g) ?? []);
  assert.equal(result.tracks.length, 87);
  assert.deepEqual(result.warnings, []);
});
