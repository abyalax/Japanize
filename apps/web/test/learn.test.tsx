// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, click, screen } from './appTestKit';
import { setup } from './practiceKit';

afterEach(cleanup);

type App = Awaited<ReturnType<typeof setup>>;
const path = (app: App) => app.router.state.location.pathname;
const waitPath = (app: App, expected: string) => vi.waitFor(() => expect(path(app)).toBe(expected));

describe('learn', () => {
  it('Continue membuka langkah pertama; keluar ke dashboard dialihkan ke learn', async () => {
    const app = await setup('/learn');
    await click('Continue');
    await waitPath(app, '/quiz');
    expect(app.router.state.location.search).toContain('lesson=1&count=10');
    await act(async () => app.navigator.go('dashboard'));
    await waitPath(app, '/learn');
    expect(await screen.findByRole('button', { name: /^Lesson 1.*Now$/ })).toBeTruthy();
  });

  it('hasil sesi kalimat dicatat dan tampil saat kembali', async () => {
    const app = await setup('/learn');
    await click(/^Sentences 1/);
    await waitPath(app, '/pola');
    while (!screen.queryByText('Session complete')) {
      await click('Skip');
      await click(/^(Next|See Results)$/);
    }
    await click('Exit');
    await waitPath(app, '/learn');
    expect(await screen.findByText('Sentences 1: 0%, you need 80% to pass.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Sentences 1.*Started$/ })).toBeTruthy();
    const { unitProgress } = await app.data();
    expect(await unitProgress.get({ track: 'sentences', number: 1 })).toMatchObject({ attempts: 1, status: 'in-progress' });
  });

  it('lulus menandai Done; sesi di luar Learn tidak dicatat', async () => {
    const app = await setup('/learn');
    const ref = { track: 'grammar', number: 1 };
    app.learn.report(5, 5);
    await app.learn.start(ref);
    app.learn.report(5, 5);
    const steps = async () => (await app.learn.overview()).steps;
    expect((await steps()).find((s) => s.ref.track === 'grammar' && s.ref.number === 1)).toMatchObject({ status: 'passed' });
    app.learn.settle();
    app.learn.report(10, 10);
    expect((await steps()).find((s) => s.ref.track === 'lesson' && s.ref.number === 1)?.status).toBe('available');
  });
});

describe('sentences', () => {
  it('daftar contoh per lesson; latihan lalu kembali', async () => {
    const app = await setup('/sentences');
    await click('Lesson 1');
    expect(document.querySelectorAll('main li')).toHaveLength(6);
    await click('Practice sentences');
    await waitPath(app, '/pola');
    expect(app.router.state.location.search).toContain('lesson=1');
    await screen.findByText(/Type the sentence|Check answer/);
    await click('Exit');
    await screen.findByRole('alertdialog');
    await click('Leave');
    await waitPath(app, '/sentences');
  });
});
