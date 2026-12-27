import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.JAPANIZE_AUDIO = 'off';
process.env.JAPANIZE_WELCOME = 'off';

import { type BootTestAppResult, bootTestApp, sleep } from './support/ink-harness.js';

async function answerWrongKana(t: BootTestAppResult) {
  for (const ch of 'zzzz') await t.press(ch);
  await t.press('\r');
  await sleep(150);
}

test('/kanaquiz opens with a 10 question run in all scripts', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('kanaquiz');
    await sleep(150);
    assert.match(t.stdout.text, /Kuis Kana · cakupan semua · soal 1\/10/);
  } finally {
    t.cleanup();
  }
});

test('a wrong kana answer shows feedback and Enter moves to the next question', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('kanaquiz');
    await sleep(150);
    await answerWrongKana(t);
    assert.match(t.stdout.text, /Salah\. Jawaban: /);
    await t.press('\r');
    await sleep(150);
    assert.match(t.stdout.text, /soal 2\/10/);
  } finally {
    t.cleanup();
  }
});

test('Esc ends the run and shows the summary, Esc again closes it', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('kanaquiz');
    await sleep(150);
    await t.press('\u001b');
    await sleep(150);
    assert.match(t.stdout.text, /Kuis Kana selesai/);
    assert.match(t.stdout.text, /Benar 0 dari 0 \(0%\)/);
    await t.press('\u001b');
    await sleep(150);
    assert.doesNotMatch(t.stdout.text, /Kuis Kana/);
  } finally {
    t.cleanup();
  }
});

test('Tab changes the quiz scope to hiragana', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('kanaquiz');
    await sleep(150);
    await t.press('\t');
    await sleep(150);
    assert.match(t.stdout.text, /cakupan hiragana/);
  } finally {
    t.cleanup();
  }
});

test('with romaji hidden, a wrong answer shows the kana instead of the romaji', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.press('\u0012'); // Ctrl+R hides romaji
    await sleep(100);
    await t.command('kanaquiz');
    await sleep(150);
    await answerWrongKana(t);
    assert.match(t.stdout.text, /Salah\. Kana: /);
    assert.doesNotMatch(t.stdout.text, /Salah\. Jawaban: /);
  } finally {
    t.cleanup();
  }
});
