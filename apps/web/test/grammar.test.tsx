import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, click, fireEvent, screen } from './appTestKit';
import { setup } from './practiceKit';

afterEach(cleanup);

const PATTERN = 'n-wa-n-desu';
const session = (route: string) => `/${route}?patternId=${PATTERN}&count=1&session=1`;

const type = async (label: string, value: string) => {
  const input = await screen.findByRole('textbox', { name: label });
  await act(async () => {
    fireEvent.change(input, { target: { value } });
  });
  return input;
};

describe('grammar', () => {
  it('pencarian pola menyaring daftar', async () => {
    await setup('/patterns');
    await type('Search patterns', 'tidak-ada-pola');
    expect(screen.getByText('No patterns match.')).toBeTruthy();
    await click('Clear search');
    await type('Search patterns', 'positif');
    expect(screen.getByRole('button', { name: /Pola Kalimat Positif/ })).toBeTruthy();
  });

  it('susun: pilih, undo, clear, hint sampai benar, lalu tersimpan', async () => {
    const app = await setup(session('build'));
    const pieces = await screen.findByRole('group', { name: 'Pieces' });
    const total = pieces.querySelectorAll('button').length;
    const chosen = () => screen.getByRole('list', { name: 'Your sentence' }).children.length;
    const pick = async () => {
      await act(async () => {
        fireEvent.click(pieces.querySelector('button') as HTMLButtonElement);
      });
    };
    await pick();
    await pick();
    await click('Undo');
    expect(chosen()).toBe(1);
    await click('Clear');
    expect(chosen()).toBe(0);

    for (let i = 0; i < total; i++) {
      await click('Hint');
      const hinted = pieces.querySelector('button.selected') as HTMLButtonElement;
      await act(async () => {
        fireEvent.click(hinted);
      });
    }
    await click('Check Answer');
    expect(screen.getByRole('status').textContent).toContain('Correct!');
    await vi.waitFor(async () => {
      const [stat] = await (await app.data()).grammar.getPatternStats();
      expect(stat).toMatchObject({ patternId: PATTERN, seen: 1, correct: 1 });
    });
    await click('See Results');
    expect(screen.getByText('Session complete')).toBeTruthy();
  });

  it('translate: skip tercatat, Enter IME tidak mengirim, ganti arah', async () => {
    const app = await setup(session('translate'));
    const input = await type('Your answer', 'abc');
    await act(async () => {
      fireEvent.keyDown(input, { key: 'Enter', isComposing: true, keyCode: 229 });
    });
    expect(screen.queryByRole('status')).toBeNull();
    await click('Skip');
    expect(screen.getByRole('status').textContent).toContain('Skipped.');
    await vi.waitFor(async () => {
      const [mistake] = await (await app.data()).grammar.getMistakes();
      expect(mistake).toMatchObject({ exercise: 'translate-ja-id', kind: 'skipped' });
    });
    await click('ID → JA');
    expect(await screen.findByText('Translate into Japanese')).toBeTruthy();
  });

  it('pola: jawaban salah menampilkan kunci lalu ringkasan', async () => {
    await setup('/pola?count=1&session=1');
    const input = await type('Type the sentence in Japanese', 'salah');
    await act(async () => {
      fireEvent.keyDown(input, { key: 'Enter' });
    });
    expect(screen.getByRole('status').textContent).toContain('Answer:');
    await click('See Results');
    expect(screen.getByText('0 / 1')).toBeTruthy();
  });

  it('keluar di tengah sesi minta konfirmasi', async () => {
    const app = await setup(session('build'));
    await screen.findByRole('group', { name: 'Pieces' });
    await click('Exit');
    await screen.findByRole('alertdialog');
    await click('Leave');
    await vi.waitFor(() => expect(app.router.state.location.pathname).toBe('/grammar'));
  });
});
