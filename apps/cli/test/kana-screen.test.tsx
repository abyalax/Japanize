import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.JAPANIZE_AUDIO = 'off';
process.env.JAPANIZE_WELCOME = 'off';

import { bootTestApp, sleep } from './support/ink-harness.js';

test('/kana opens the hiragana chart with romaji', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('kana');
    await sleep(150);
    assert.match(t.stdout.text, /Kana Chart · Hiragana/);
    assert.match(t.stdout.text, /あ a/);
  } finally {
    t.cleanup();
  }
});

test('Tab switches the kana chart to katakana and Esc returns to dashboard', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('kana');
    await sleep(150);
    await t.press('\t');
    await sleep(150);
    assert.match(t.stdout.text, /Kana Chart · Katakana/);
    assert.match(t.stdout.text, /ア a/);
    await t.press('\u001b');
    await sleep(150);
    assert.doesNotMatch(t.stdout.text, /Kana Chart/);
  } finally {
    t.cleanup();
  }
});

test('Ctrl+R hides romaji in the kana chart and shows it again', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('kana');
    await sleep(150);
    assert.match(t.stdout.text, /か ka/);
    await t.press('\u0012'); // Ctrl+R
    await sleep(150);
    assert.match(t.stdout.text, /romaji tersembunyi/);
    assert.match(t.stdout.text, /か/);
    assert.doesNotMatch(t.stdout.text, /か ka/);
    await t.press('\u0012');
    await sleep(150);
    assert.match(t.stdout.text, /か ka/);
  } finally {
    t.cleanup();
  }
});
