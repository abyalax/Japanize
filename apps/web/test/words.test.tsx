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
    await fill('Saring kata', 'saya');
    expect(screen.getByText('わたし')).toBeTruthy();
    await fill('Saring kata', 'zzzzzz');
    expect(screen.getByText('Tidak ada kata yang cocok dengan saringan ini.')).toBeTruthy();
    await click('Tampilkan semua kata');
    await click('Pelajaran 2');
    expect((await screen.findByRole('button', { name: 'Pelajaran 2' })).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText('わたし')).toBeNull();
  });

  it('tambah, edit, hapus kata sendiri; kata bawaan tidak bisa diedit', async () => {
    const data = setup('/words?lesson=1');
    await screen.findByText('わたし');
    expect(screen.queryByRole('button', { name: /わたし/ })).toBeNull();

    await click('Tambah kata');
    await fill('Jepang', 'ねこ');
    await fill('Arti', 'kucing');
    await click('Simpan kata');
    await click(/ねこ/);

    await fill('Arti', 'kucing rumah');
    await click('Simpan kata');
    expect(await screen.findByText('kucing rumah')).toBeTruthy();

    await click(/ねこ/);
    await click('Hapus kata');
    await click('Konfirmasi hapus');
    expect(await screen.findByText('Dihapus “ねこ”.')).toBeTruthy();
    await vi.waitFor(() => expect(screen.queryByText('ねこ')).toBeNull());
    const cards = await (await data()).vocabulary.getCards([1]);
    expect(cards.some((card) => card.ja === 'ねこ')).toBe(false);
  });

  it('kata kembar ditolak dengan pesan', async () => {
    setup('/words?lesson=1');
    await click('Tambah kata');
    await fill('Jepang', 'わたし');
    await fill('Arti', 'saya');
    await click('Simpan kata');
    expect((await screen.findByRole('alert')).textContent).toContain('sudah ada di pelajaran 1');
  });
});

describe('search', () => {
  it('mencari lintas tipe dan menyaring per tipe', async () => {
    setup('/search');
    await fill('Cari kana, kanji, atau arti', 'わたしはがくせい');
    const pick = async (name: string) => {
      const types = await screen.findByRole('group', { name: 'Jenis hasil' });
      await act(async () => {
        fireEvent.click(within(types).getByRole('button', { name }));
      });
    };
    await pick('Kalimat');
    expect(screen.getByText('わたし は がくせい です。')).toBeTruthy();
    await pick('Kata');
    await fill('Cari kana, kanji, atau arti', 'saya');
    expect(screen.getByText('わたし')).toBeTruthy();
    await fill('Cari kana, kanji, atau arti', 'qqqqqqqq');
    expect(screen.getByText('Tidak ada yang cocok dengan pencarianmu.')).toBeTruthy();
  });
});
