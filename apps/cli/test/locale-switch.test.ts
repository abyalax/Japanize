/** Smoke test bahasa: teks layar berganti saat /locale diubah (id -> en). */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bootSampleApp } from './support/ink-harness';

const screen = (t: Awaited<ReturnType<typeof bootSampleApp>>) => t.stdout.text;

test('locale: /locale en membuat teks layar berbahasa Inggris', async () => {
  const t = await bootSampleApp('japanize-locale-');
  try {
    assert.match(screen(t), /Tekan "\/" untuk command palette/);
    await t.command('locale en');
    assert.match(screen(t), /Press "\/" for the command palette/);
    assert.doesNotMatch(screen(t), /Tekan "\/"/);
  } finally {
    t.cleanup();
  }
});
