// jscpd:ignore-start
import { within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRepositoryLoader, openRepositories } from '@/data/repositories';
import { App, act, cleanup, click, createAppRouter, createMemoryRouter, fireEvent, render, screen } from './appTestKit';
import { seedFiles } from './seedFiles';

afterEach(cleanup);

let counter = 0;
function setup(entry: string) {
  const name = `words-${++counter}`;
  const data = createRepositoryLoader(() => openRepositories(seedFiles(), name));
  const app = createAppRouter({ create: (routes) => createMemoryRouter(routes, { initialEntries: [entry] }) });
  render(<App app={app} data={data} />);
  return data;
}

const fill = async (label: string, value: string) => {
  const input = await screen.findByRole('textbox', { name: label });
  await act(async () => {
    fireEvent.change(input, { target: { value } });
  });
};
// jscpd:ignore-end

describe('words', () => {
  it('filter dan pill pelajaran', async () => {
    setup('/words');
    await fill('Filter words', 'saya');
    expect(screen.getByText('わたし')).toBeTruthy();
    await fill('Filter words', 'zzzzzz');
    expect(screen.getByText('No words match this filter.')).toBeTruthy();
    await click('Show all words');
    await click('Lesson 2');
    expect((await screen.findByRole('button', { name: 'Lesson 2' })).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText('わたし')).toBeNull();
  });

  it('tambah, edit, hapus kata sendiri; kata bawaan tidak bisa diedit', async () => {
    const data = setup('/words?lesson=1');
    await screen.findByText('わたし');
    expect(screen.queryByRole('button', { name: /わたし/ })).toBeNull();

    await click('Add word');
    await fill('Japanese', 'ねこ');
    await fill('Meaning', 'kucing');
    await click('Save word');
    await click(/ねこ/);

    await fill('Meaning', 'kucing rumah');
    await click('Save word');
    expect(await screen.findByText('kucing rumah')).toBeTruthy();

    await click(/ねこ/);
    await click('Delete word');
    await click('Confirm delete');
    expect(await screen.findByText('Deleted “ねこ”.')).toBeTruthy();
    await vi.waitFor(() => expect(screen.queryByText('ねこ')).toBeNull());
    const cards = await (await data()).vocabulary.getCards([1]);
    expect(cards.some((card) => card.ja === 'ねこ')).toBe(false);
  });

  it('kata kembar ditolak dengan pesan', async () => {
    setup('/words?lesson=1');
    await click('Add word');
    await fill('Japanese', 'わたし');
    await fill('Meaning', 'saya');
    await click('Save word');
    expect((await screen.findByRole('alert')).textContent).toContain('already in lesson 1');
  });
});

describe('search', () => {
  it('mencari lintas tipe dan menyaring per tipe', async () => {
    setup('/search');
    await fill('Search kana, kanji or meaning', 'わたしはがくせい');
    const pick = async (name: string) => {
      const types = await screen.findByRole('group', { name: 'Result type' });
      await act(async () => {
        fireEvent.click(within(types).getByRole('button', { name }));
      });
    };
    await pick('Sentences');
    expect(screen.getByText('わたし は がくせい です。')).toBeTruthy();
    await pick('Words');
    await fill('Search kana, kanji or meaning', 'saya');
    expect(screen.getByText('わたし')).toBeTruthy();
    await fill('Search kana, kanji or meaning', 'qqqqqqqq');
    expect(screen.getByText('Nothing matches your search.')).toBeTruthy();
  });
});
