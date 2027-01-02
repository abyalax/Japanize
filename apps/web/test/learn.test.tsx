// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, click, confirmExitDialog, screen } from './appTestKit';
import { setup } from './practiceKit';

afterEach(cleanup);

type App = Awaited<ReturnType<typeof setup>>;
const path = (app: App) => app.router.state.location.pathname;
const waitPath = (app: App, expected: string) => vi.waitFor(() => expect(path(app)).toBe(expected));

describe('learn', () => {
  it('Continue membuka langkah pertama; keluar ke dashboard dialihkan ke learn', async () => {
    const app = await setup('/learn');
    await click('Lanjut');
    await waitPath(app, '/quiz');
    expect(app.router.state.location.search).toContain('lesson=1&count=10');
    await act(async () => app.navigator.go('dashboard'));
    await waitPath(app, '/learn');
    expect(await screen.findByRole('button', { name: /^Pelajaran 1.*Sekarang$/ })).toBeTruthy();
  });

  it('hasil sesi kalimat dicatat dan tampil saat kembali', async () => {
    const app = await setup('/learn');
    await click(/^Kalimat 1/);
    await waitPath(app, '/pola');
    while (!screen.queryByText('Sesi selesai')) {
      await click('Lewati');
      await click(/^(Lanjut|Lihat hasil)$/);
    }
    await click('Keluar');
    await waitPath(app, '/learn');
    expect(await screen.findByText('Kalimat 1: 0%, kamu perlu 80% untuk lulus.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Kalimat 1.*Dimulai$/ })).toBeTruthy();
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
    await click('Pelajaran 1');
    expect(document.querySelectorAll('main li')).toHaveLength(6);
    await click('Latihan kalimat');
    await waitPath(app, '/pola');
    expect(app.router.state.location.search).toContain('lesson=1');
    await screen.findByText(/Ketik kalimatnya|Cek jawaban/);
    await click('Keluar');
    await confirmExitDialog();
    await waitPath(app, '/sentences');
  });
});
