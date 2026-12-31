import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.JAPANIZE_AUDIO = 'off';
process.env.JAPANIZE_WELCOME = 'off';

import { bootTestApp } from './support/ink-harness.js';

test('/kana opens the hiragana chart with romaji', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('kana');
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
    await t.press('\t');
    assert.match(t.stdout.text, /Kana Chart · Katakana/);
    assert.match(t.stdout.text, /ア a/);
    await t.press('\u001b');
    assert.doesNotMatch(t.stdout.text, /Kana Chart/);
  } finally {
    t.cleanup();
  }
});

test('Ctrl+R hides romaji in the kana chart and shows it again', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('kana');
    assert.match(t.stdout.text, /か ka/);
    await t.press('\u0012'); // Ctrl+R
    assert.match(t.stdout.text, /romaji tersembunyi/);
    assert.match(t.stdout.text, /か/);
    assert.doesNotMatch(t.stdout.text, /か ka/);
    await t.press('\u0012');
    assert.match(t.stdout.text, /か ka/);
  } finally {
    t.cleanup();
  }
});

test('panah kanan/kiri menggeser antar kelompok kana dan berhenti di ujung', async () => {
  const t = await bootTestApp({ columns: 100 });
  const slide = async (key: string) => {
    await t.press(key);
    await new Promise((resolve) => setTimeout(resolve, 200));
  };
  try {
    await t.command('kana');
    assert.match(t.stdout.text, /● Seion/);
    assert.doesNotMatch(t.stdout.text, /が ga/);
    await slide('\u001b[D'); // sudah di ujung kiri
    assert.match(t.stdout.text, /● Seion/);
    await slide('\u001b[C');
    assert.match(t.stdout.text, /● Dakuon/);
    assert.match(t.stdout.text, /が ga/);
    assert.doesNotMatch(t.stdout.text, /か ka/);
    for (let i = 0; i < 3; i++) await slide('\u001b[C');
    assert.match(t.stdout.text, /● Youon/);
    assert.match(t.stdout.text, /きゃ kya/);
    await slide('\u001b[D');
    assert.match(t.stdout.text, /● Handakuon/);
  } finally {
    t.cleanup();
  }
});
