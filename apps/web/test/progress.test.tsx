import { cardKey } from '@japanize/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { openRepositories } from '@/data/repositories';
import { cleanup, click, screen } from './appTestKit';
import { setup } from './practiceKit';
import { seedFiles } from './seedFiles';

afterEach(cleanup);

/** Satu sesi dengan satu jawaban salah yang sudah jatuh tempo. */
async function oneMiss(name: string) {
  const { vocabulary, stats } = await openRepositories(seedFiles(), name);
  const [card] = await vocabulary.getCards();
  if (!card) throw new Error('data kosong');
  const at = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const key = cardKey(card);
  await stats.recordQuizSession({
    startedAt: at,
    finishedAt: at,
    direction: 'ja-meaning',
    mode: 'choice',
    lessons: '1',
    summary: {
      total: 1,
      correct: 0,
      close: 0,
      wrong: 1,
      skipped: 0,
      points: 0,
      accuracy: 0,
      seconds: 1,
      average: 1,
      bestStreak: 0,
    },
    answers: [{ cardKey: key, verdict: 'wrong', givenText: 'x', seconds: 1, hintsUsed: 0, points: 0, answeredAt: at }],
    wordStats: [{ cardKey: key, seen: 1, correct: 0, lastSeenAt: at, dueAt: at, ease: 2.5, intervalDays: 1, reps: 0 }],
  });
}

describe('review dan progress', () => {
  it.each([
    ['/review', 'Belum ada yang jatuh tempo.'],
    ['/stats', /Belum ada jawaban/],
    ['/weak', 'Belum ada kata yang salah.'],
    ['/history', 'Belum ada sesi.'],
    ['/gstats', 'Belum ada latihan tata bahasa.'],
  ])('%s punya empty state', async (path, message) => {
    await setup(path);
    expect(await screen.findByText(message)).toBeTruthy();
  });

  it('review menampilkan kata jatuh tempo, titik nav, lalu memulai sesi', async () => {
    const app = await setup('/review', oneMiss);
    expect(await screen.findByRole('heading', { name: '1 item jatuh tempo' })).toBeTruthy();
    expect(screen.getByText(/terlambat/)).toBeTruthy();
    expect(await screen.findByTestId('review-dot')).toBeTruthy();

    await click('Mulai ulasan');
    expect(app.router.state.location.search).toContain('source=due');
    const progress = await screen.findByRole('progressbar', { name: 'Progres kuis' });
    expect(progress.getAttribute('aria-valuemax')).toBe('1');
  });

  it.each([
    ['/weak', 'Latih kata lemah', 'weak'],
    ['/stats', 'Latih item lemah', 'weak'],
    ['/history', 'Ulangi kesalahan terakhir', 'missed'],
  ])('%s: latih ulang hanya berisi kata yang salah', async (path, button, source) => {
    const app = await setup(path, oneMiss);
    await click(button);
    expect(app.router.state.location.search).toContain(`source=${source}`);
    const progress = await screen.findByRole('progressbar', { name: 'Progres kuis' });
    expect(progress.getAttribute('aria-valuemax')).toBe('1');
  });
});
