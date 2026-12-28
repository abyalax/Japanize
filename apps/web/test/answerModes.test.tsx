// jscpd:ignore-start
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRepositoryLoader, openRepositories } from '@/data/repositories';
import { App, act, cleanup, click, createAppRouter, createMemoryRouter, fireEvent, render, screen } from './appTestKit';
import { seedFiles } from './seedFiles';

afterEach(cleanup);

// jscpd:ignore-end

let counter = 0;
async function setup(mode: 'type' | 'flash') {
  const name = `modes-${++counter}`;
  const data = createRepositoryLoader(() => openRepositories(seedFiles(), name));
  const { settings } = await data();
  await settings.save({ ...(await settings.load()), mode, shuffle: false });
  const app = createAppRouter({
    create: (routes) => createMemoryRouter(routes, { initialEntries: ['/quiz?session=1&lesson=1&count=2'] }),
  });
  render(<App app={app} data={data} />);
  await screen.findByRole('progressbar', { name: 'Quiz progress' });
  return data;
}

const type = async (value: string, options: { isComposing?: boolean } = {}) => {
  const input = screen.getByRole('textbox', { name: 'Your answer' });
  await act(async () => {
    fireEvent.change(input, { target: { value } });
    fireEvent.keyDown(input, { key: 'Enter', ...options });
  });
};

describe('mode ketik', () => {
  it('menerima romaji; Enter saat konversi IME tidak mengirim', async () => {
    await setup('type');
    await type('watashi', { isComposing: true });
    expect(screen.queryByRole('status')).toBeNull();
    await type('watashi');
    expect(screen.getByRole('status').textContent).toContain('Correct!');
  });

  it('hint, skip, dan hasilnya tersimpan', async () => {
    const data = await setup('type');
    await click('Show hint');
    expect(screen.getByText(/_/)).toBeTruthy();
    await click('Skip');
    expect(screen.getByRole('status').textContent).toContain('Skipped.');
    await click('Next Question');
    await type('salah');
    await click('See Results');
    expect(screen.getByText(/· Skipped$/)).toBeTruthy();
    await vi.waitFor(async () => {
      const [session] = await (await data()).stats.getRecentSessions(1);
      expect(session).toMatchObject({ mode: 'type', summary: { total: 2, skipped: 1, wrong: 1 } });
    });
  });
});

describe('mode flashcard', () => {
  it('balik kartu, nilai sendiri, langsung lanjut sampai hasil', async () => {
    await setup('flash');
    expect(screen.queryByRole('button', { name: 'I knew it' })).toBeNull();
    await click('Show answer');
    await click('I knew it');
    expect(screen.getByText('2 / 2')).toBeTruthy();
    await click('Show answer');
    await act(async () => {
      fireEvent.keyDown(window, { key: '1' });
    });
    expect(screen.getByText('Session Complete')).toBeTruthy();
    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect(screen.getByText(/Not remembered/)).toBeTruthy();
  });
});
