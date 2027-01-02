import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCards, recordQuizSession, upsertWordStat } from '@japanize/database';
import { cardKey } from '@japanize/shared';
import { boot } from '../support/app-boot.js';

test('P3: /stats menampilkan overview dan progres per deck; /due mengulang kata yang jatuh tempo', async () => {
  const t = await boot();
  try {
    const card = getCards(t.app.db)[0];
    const key = cardKey(card);
    const now = new Date().toISOString();
    upsertWordStat(t.app.db, {
      cardKey: key,
      seen: 2,
      correct: 1,
      lastSeenAt: now,
      dueAt: '2000-01-01T00:00:00.000Z',
      ease: 2.5,
      intervalDays: 1,
      reps: 1,
    });
    recordQuizSession(t.app.db, {
      startedAt: now,
      finishedAt: now,
      direction: 'meaning-ja',
      mode: 'type',
      lessons: 'all',
      summary: {
        total: 1,
        correct: 1,
        close: 0,
        wrong: 0,
        skipped: 0,
        points: 1,
        accuracy: 100,
        seconds: 1,
        average: 1,
        bestStreak: 1,
      },
      answers: [{ cardKey: key, verdict: 'correct', givenText: '', seconds: 1, hintsUsed: 0, points: 1, answeredAt: now }],
      wordStats: [],
    });

    await t.command('stats'); // muat ulang statistik dari database
    assert.match(t.stdout.text, /Study activity/);
    assert.match(t.stdout.text, /1 day/);
    await t.press('3');
    assert.match(t.stdout.text, /Progress per deck/);

    await t.command('due -n 1');
    assert.match(t.stdout.text, /Soal 1\/1/);
    assert.ok(t.stdout.text.includes(card.idn), 'kata yang jatuh tempo harus muncul sebagai soal');
  } finally {
    t.cleanup();
  }
});
