/** History entries: screens that were left, kept as plain text above the active screen. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { commandFor, createTranscript, TRANSCRIPT_LIMIT } from '../src/shell/transcript.js';
import { bootSampleApp } from './support/ink-harness.js';

const ESC = '\u001b';

test('the store commits only declared screens and keeps the newest 50', () => {
  const transcript = createTranscript();
  transcript.commit('/dashboard');
  assert.equal(transcript.entries().length, 0);
  for (let i = 0; i < TRANSCRIPT_LIMIT + 5; i++) {
    transcript.declare([`line ${i}`]);
    transcript.commit('/kana');
  }
  assert.equal(transcript.entries().length, TRANSCRIPT_LIMIT);
  assert.deepEqual(transcript.entries()[0].lines, ['line 5']);
  assert.equal(commandFor('words', '?lesson=2'), '/words 2');
  assert.equal(commandFor('pola', '?session=3'), '/kalimat');
});

test('leaving screens adds entries, oldest first, above the active screen; the dashboard adds none', async () => {
  const t = await bootSampleApp('japanize-transcript-');
  try {
    await t.press(ESC);
    await t.command('kana');
    assert.doesNotMatch(t.stdout.text, /› \/kana/);
    await t.press(ESC);
    assert.equal(t.stdout.text.match(/\d\d:\d\d › \/kana/g)?.length, 1);
    assert.doesNotMatch(t.stdout.text, /› \/dashboard/);
    await t.command('weak 3');
    await t.press(ESC);
    const text = t.stdout.text;
    const at = (pattern: RegExp) => text.search(pattern);
    assert.ok(at(/› \/kana/) >= 0 && at(/› \/kana/) < at(/› \/weak 3/), text);
    assert.ok(at(/› \/weak 3/) < at(/Deck termuat/), text);
  } finally {
    t.cleanup();
  }
});
