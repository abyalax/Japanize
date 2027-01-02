import { SHELL } from '@japanize/i18n';

// judul route sesuai bahasa tes (id); lihat setup.ts
const ROUTE_TITLES = SHELL.id.titles;

import { type LearnPort, ROUTE_IDS } from '@japanize/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, act, cleanup, createAppRouter, createMemoryRouter, fireEvent, render, screen } from './appTestKit';

afterEach(cleanup);

function setup(entry = '/', learn?: LearnPort) {
  const app = createAppRouter({ learn, create: (routes) => createMemoryRouter(routes, { initialEntries: [entry] }) });
  render(<App app={app} />);
  const path = () => app.router.state.location.pathname;
  const run = (action: () => unknown) =>
    act(async () => {
      await action();
    });
  return { ...app, path, run };
}

const heading = (name: string) => screen.findByRole('heading', { name });
const quizReady = () => screen.findByRole('progressbar', { name: 'Progres kuis' });
const dialog = () => screen.queryByRole('alertdialog');
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('router', () => {
  it.each(ROUTE_IDS)('route %s punya halaman', async (id) => {
    setup(id === 'dashboard' ? '/' : `/${id}`);
    // layar quiz tanpa judul (artboard `Quiz`)
    if (id === 'quiz') return void expect(await quizReady()).toBeTruthy();
    expect(await heading(ROUTE_TITLES[id])).toBeTruthy();
  });

  it('path tak dikenal kembali ke dashboard', async () => {
    const app = setup('/tidak-ada');
    await vi.waitFor(() => expect(app.path()).toBe('/'));
  });

  it('parameter dibaca dari URL (kondisi setelah refresh)', async () => {
    setup('/build?patternId=n-wa-n-desu&count=3&session=7');
    await heading(ROUTE_TITLES.build);
    const progress = await screen.findByRole('progressbar', { name: 'Progres sesi' });
    expect(progress.getAttribute('aria-valuemax')).toBe('3');
  });

  it('navigator.go menulis parameter ke URL', async () => {
    const app = setup();
    await app.run(() => app.navigator.go('words', { lesson: 4 }));
    expect(app.router.state.location.search).toBe('?lesson=4');
  });
});

/** Buka aplikasi lalu masuk ke sesi quiz. */
async function inQuiz(learn?: LearnPort) {
  const app = setup('/', learn);
  await app.run(() => app.navigator.go('quiz', { session: 1 }));
  // guard baru aktif setelah soal dimuat
  await quizReady();
  await app.run(() => {});
  return app;
}

/** Keluar dari sesi lewat back, setuju di dialog. */
async function leaveByBack(app: ReturnType<typeof setup>) {
  await app.run(() => app.router.navigate(-1));
  await app.run(() => press('Keluar'));
}

describe('sesi', () => {
  it('konfirmasi saat keluar: batal tetap, setuju pergi', async () => {
    const app = await inQuiz();
    await app.run(() => app.router.navigate(-1));
    expect(dialog()).toBeTruthy();
    press('Lanjut latihan');
    expect(dialog()).toBeNull();
    expect(app.path()).toBe('/quiz');

    await leaveByBack(app);
    expect(app.path()).toBe('/');
  });

  it('sesi yang ditinggalkan tidak terbuka lagi lewat forward', async () => {
    const app = await inQuiz();
    await leaveByBack(app);
    await app.run(() => app.router.navigate(1));
    await vi.waitFor(() => expect(app.path()).toBe('/'));
    expect(dialog()).toBeNull();
  });

  it('pergi dari sesi mengganti entri history', async () => {
    const app = await inQuiz();
    await app.run(() => app.navigator.go('stats'));
    await app.run(() => press('Keluar'));
    await app.run(() => app.router.navigate(-1));
    expect(app.path()).toBe('/');
  });

  it('learnGuard: keluar dari sesi belajar ke dashboard dialihkan ke learn', async () => {
    const settle = vi.fn();
    const app = await inQuiz({ isLinked: () => true, isRunning: () => true, settle });
    await app.run(() => app.navigator.go('dashboard'));
    await app.run(() => press('Keluar'));
    await vi.waitFor(() => expect(app.path()).toBe('/learn'));
    expect(settle).toHaveBeenCalledOnce();
  });
});
