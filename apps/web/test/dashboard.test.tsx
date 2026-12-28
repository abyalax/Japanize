import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { createAppRouter } from '@/app/router/createAppRouter';
import { createRepositoryLoader, type LoadRepositories, openRepositories } from '@/data/repositories';
import { seedFiles } from './seedFiles';

afterEach(cleanup);

let counter = 0;
const loader = () => {
  const name = `dashboard-${++counter}`;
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
    expect(await pressed(/All lessons/)).toBe('true');
    expect(await button(/Lesson 8/)).toBeTruthy();
    expect(await pressed('10 Questions')).toBe('true');
    expect(((await button('N4')) as HTMLButtonElement).disabled).toBe(true);
  });

  it('mulai quiz membawa pelajaran dan jumlah soal ke URL', async () => {
    const app = setup();
    await click(/Lesson 3/);
    await click('15 Questions');
    await click('Start Quiz');
    await vi.waitFor(() => expect(app.router.state.location.pathname).toBe('/quiz'));
    const search = new URLSearchParams(app.router.state.location.search);
    expect([search.get('lesson'), search.get('count')]).toEqual(['3', '15']);
    expect(search.get('session')).toMatch(/^\d+$/);
  });

  it('pilihan tersimpan dan dipakai lagi saat dibuka ulang', async () => {
    const first = setup();
    await click(/Lesson 2/);
    await click('5 Questions');
    await act(async () => {
      fireEvent.click(await screen.findByRole('switch', { name: 'Show Romaji' }));
    });
    await vi.waitFor(async () => {
      expect(await (await first.data()).settings.load()).toMatchObject({ lessons: '2', count: 5, hideRomaji: true });
    });
    first.unmount();

    setup(first.data);
    expect(await pressed(/Lesson 2/)).toBe('true');
    expect(await pressed('5 Questions')).toBe('true');
    expect((await screen.findByRole('switch', { name: 'Show Romaji' })).getAttribute('aria-checked')).toBe('false');
  });

  it('gagal memuat menampilkan tombol coba lagi', async () => {
    const working = loader();
    let fail = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    setup(() => (fail ? Promise.reject(new Error('blocked')) : working()));
    expect(await screen.findByText('Your lessons could not be loaded.')).toBeTruthy();
    fail = false;
    await click('Try again');
    expect(await button('Start Quiz')).toBeTruthy();
    vi.restoreAllMocks();
  });
});
