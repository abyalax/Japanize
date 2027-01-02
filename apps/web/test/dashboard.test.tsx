import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRepositoryLoader, type LoadRepositories, openRepositories } from '@/data/repositories';
import { App, act, cleanup, createAppRouter, createMemoryRouter, fireEvent, render, screen } from './appTestKit';
import { seedFiles } from './seedFiles';

afterEach(cleanup);

let counter = 0;
const loader = () => {
  const name = `dashboard-${Date.now()}-${++counter}-${crypto.randomUUID()}`;
  return createRepositoryLoader(() => openRepositories(seedFiles(), name));
};

function setup(data: LoadRepositories = loader()) {
  const app = createAppRouter({ create: (routes) => createMemoryRouter(routes, { initialEntries: ['/'] }) });
  const view = render(<App app={app} data={data} />);
  return { ...app, ...view, data };
}

const button = (name: string | RegExp) => screen.findByRole('button', { name });
const click = async (name: string | RegExp) => {
  const element = await button(name);
  await act(async () => {
    fireEvent.click(element);
  });
};
const pressed = async (name: string | RegExp) => (await button(name)).getAttribute('aria-pressed');

describe('dashboard', () => {
  it('menampilkan pelajaran dari data dengan pilihan awal semua dan 10 soal', async () => {
    setup();
    expect(await pressed(/Semua pelajaran/)).toBe('true');
    expect(await button(/Lesson 8/)).toBeTruthy();
    expect(await pressed('10 soal')).toBe('true');
    expect(((await button('N4')) as HTMLButtonElement).disabled).toBe(true);
  });

  it('mulai quiz membawa pelajaran dan jumlah soal ke URL', async () => {
    const app = setup();
    await click(/Lesson 3/);
    await click('15 soal');
    await click('Mulai Kuis');
    await vi.waitFor(() => expect(app.router.state.location.pathname).toBe('/quiz'));
    const search = new URLSearchParams(app.router.state.location.search);
    expect([search.get('lesson'), search.get('count')]).toEqual(['3', '15']);
    expect(search.get('session')).toMatch(/^\d+$/);
  });

  it('pilihan tersimpan dan dipakai lagi saat dibuka ulang', async () => {
    const first = setup();
    await click(/Lesson 2/);
    await click('5 soal');
    await act(async () => {
      fireEvent.click(await screen.findByRole('switch', { name: 'Tampilkan romaji' }));
    });
    await vi.waitFor(async () => {
      expect(await (await first.data()).settings.load()).toMatchObject({ lessons: '2', count: 5, hideRomaji: true });
    });
    first.unmount();

    setup(first.data);
    expect(await pressed(/Lesson 2/)).toBe('true');
    expect(await pressed('5 soal')).toBe('true');
    expect((await screen.findByRole('switch', { name: 'Tampilkan romaji' })).getAttribute('aria-checked')).toBe('false');
  });

  it('gagal memuat menampilkan tombol coba lagi', async () => {
    const working = loader();
    let fail = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    setup(() => (fail ? Promise.reject(new Error('blocked')) : working()));
    expect(await screen.findByText('Pelajaranmu tidak bisa dimuat.')).toBeTruthy();
    fail = false;
    await click('Coba lagi');
    expect(await button('Mulai Kuis')).toBeTruthy();
    vi.restoreAllMocks();
  });
});
