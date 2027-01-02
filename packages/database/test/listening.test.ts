import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { exportProgress, getListeningProgress, importProgress, openDatabase, recordListeningPlay } from '../src/index.js';

test('progres listening ikut ekspor/impor tanpa menggandakan hitungan', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'listening-db-'));
  const from = openDatabase(':memory:');
  recordListeningPlay(from, 'minna_shokyu_1_001', new Date('2027-01-01T00:00:00Z'));
  recordListeningPlay(from, 'minna_shokyu_1_001', new Date('2027-01-02T00:00:00Z'));
  await exportProgress(from, dir);

  const to = openDatabase(':memory:');
  assert.equal(importProgress(to, dir).listening, 1);
  importProgress(to, dir);
  assert.deepEqual(getListeningProgress(to), getListeningProgress(from));
  assert.equal(getListeningProgress(to).minna_shokyu_1_001.plays, 2);
});
