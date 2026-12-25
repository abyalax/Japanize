/** Saran nilai untuk pengaturan ber-pilihan tetap (/set theme default|colorize|agentic) di command palette. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registry } from '../src/command/registry.js';
import type { CliCtx } from '../src/command/types.js';

const ctx = { currentScreen: 'dashboard' } as unknown as CliCtx;

test('setelah "/set theme " palette menawarkan tiga tema, bukan kosong', () => {
  const names = registry.suggest(ctx, 'set theme ').map((cmd) => cmd.name);
  assert.deepEqual(names, ['default', 'colorize', 'agentic']);
});

test('huruf awal menyaring pilihan tema (fuzzy)', () => {
  const names = registry.suggest(ctx, 'set theme co').map((cmd) => cmd.name);
  assert.equal(names[0], 'colorize');
});

test('/set theme tanpa nilai tetap dijalankan sebagai tampilan (node induk punya handler)', () => {
  const { command, args } = registry.resolve(['set', 'theme']);
  assert.equal(command.handler !== undefined, true);
  assert.deepEqual(command.path, ['set', 'theme']);
  assert.deepEqual(args, []);
});

test('/set theme agentic di-resolve ke subperintah nilai', () => {
  const { command, args } = registry.resolve(['set', 'theme', 'agentic']);
  assert.deepEqual(command.path, ['set', 'theme', 'agentic']);
  assert.deepEqual(args, []);
});

test('pengaturan tanpa pilihan tetap (mis. count) tidak mendapat saran nilai', () => {
  assert.deepEqual(
    registry.suggest(ctx, 'set count ').map((c) => c.name),
    [],
  );
});
