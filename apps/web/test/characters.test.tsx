// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, click, fireEvent, screen } from './appTestKit';
import { setup } from './practiceKit';

afterEach(cleanup);

async function type(label: string, value: string) {
  const input = await screen.findByLabelText(label);
  await act(async () => {
    fireEvent.change(input, { target: { value } });
    fireEvent.keyDown(input, { key: 'Enter' });
  });
}

describe('karakter', () => {
  it('kana: ganti script dan semua kelompok tampil', async () => {
    await setup('/kana');
    expect(await screen.findByText('きゃ')).toBeTruthy();
    expect(screen.getByText('ぱ')).toBeTruthy();
    await click('Katakana');
    expect(screen.getByText('キャ')).toBeTruthy();
    expect(screen.queryByText('きゃ')).toBeNull();
  });

  it('kanaquiz: sepuluh soal lalu ringkasan berisi yang salah', async () => {
    await setup('/kanaquiz');
    for (let i = 0; i < 10; i++) {
      await type('Romaji', 'xx');
      await click(i === 9 ? 'See Results' : 'Next');
    }
    expect(screen.getByText('0 / 10')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Missed' }).children).toHaveLength(10);
  });

  it('kanji: filter level dan latihan', async () => {
    await setup('/kanji');
    expect(await screen.findByText('日')).toBeTruthy();
    const n5 = document.querySelectorAll('main li').length;
    await click('N4');
    expect(document.querySelectorAll('main li').length).toBeGreaterThan(n5);
    await click('Practice kanji');
    await type('Meaning or reading', 'xx');
    await vi.waitFor(() => expect(screen.getByText(/^Not quite\./)).toBeTruthy());
  });
});
