import { strFromU8, unzipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeckImportError, parseDeckFile } from '@/data/deckImport';
import { exportProgressZip } from '@/data/exportProgress';
import { createRepositoryLoader, openRepositories } from '@/data/repositories';
import { App, act, cleanup, click, createAppRouter, createMemoryRouter, fireEvent, render, screen } from './appTestKit';
import { seedFiles } from './seedFiles';

afterEach(cleanup);

const HEADER = 'id,word,category,subcategory,arti,lesson,notes';
const DECK = `${HEADER}\n1,いぬ,noun,,anjing,7,\n2,ねこ,noun,,kucing,7,\n`;

// jscpd:ignore-start
let counter = 0;
const freshName = () => `settings-${++counter}`;

function setup(entry: string) {
  const name = freshName();
  const data = createRepositoryLoader(() => openRepositories(seedFiles(), name));
  const app = createAppRouter({ create: (routes) => createMemoryRouter(routes, { initialEntries: [entry] }) });
  render(<App app={app} data={data} />);
  return { ...app, data };
}
// jscpd:ignore-end

const settingsOf = async (app: ReturnType<typeof setup>) => (await app.data()).settings.load();

describe('settings', () => {
  it('perubahan langsung tersimpan; strict belum bisa dipakai', async () => {
    const app = setup('/settings');
    await click('JA → Arti');
    await click('20');
    await act(async () => {
      fireEvent.click(screen.getByRole('switch', { name: 'Timer' }));
    });
    await vi.waitFor(async () =>
      expect(await settingsOf(app)).toMatchObject({ direction: 'ja-meaning', count: 20, timer: true }),
    );
    expect((screen.getByRole('switch', { name: 'Strict mode' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('import minta konfirmasi, lalu bisa dikembalikan ke kata bawaan', async () => {
    const app = setup('/settings');
    const input = await screen.findByLabelText('Deck file');
    await act(async () => {
      fireEvent.change(input, { target: { files: [new File([DECK], 'mine.csv')] } });
    });
    await click('Import');
    expect(await screen.findByText('Imported 2 words from mine.csv.')).toBeTruthy();
    const { vocabulary } = await app.data();
    expect((await vocabulary.getCards()).map((card) => card.ja)).toEqual(['いぬ', 'ねこ']);

    await click('Restore built-in words');
    expect(await screen.findByText('Built-in words restored.')).toBeTruthy();
    expect((await vocabulary.getCards()).length).toBeGreaterThan(2);
    expect(await vocabulary.hasCustomDeck()).toBe(false);
  });

  it('pembaruan data bawaan tidak menimpa deck hasil import', async () => {
    const name = freshName();
    const files = seedFiles();
    const first = await openRepositories(files, name);
    await first.vocabulary.importDeck(parseDeckFile(DECK, 'mine.csv'));
    const next = await openRepositories(
      { ...files, vocabulary: `${files.vocabulary.trimEnd()}\n999,そら,noun,,langit,1,\n` },
      name,
    );
    expect((await next.vocabulary.getCards()).map((card) => card.ja)).toEqual(['いぬ', 'ねこ']);
  });

  it.each([
    ['header salah', 'a,b\n1,2\n'],
    ['kosong', `${HEADER}\n`],
    ['tanpa lesson', `${HEADER}\n1,いぬ,noun,,anjing,,\n`],
    ['tanpa arti', `${HEADER}\n1,いぬ,noun,,,1,\n`],
    ['kata ganda', `${HEADER}\n1,いぬ,noun,,anjing,1,\n2,いぬ,noun,,anjing,1,\n`],
  ])('menolak deck: %s', (_, text) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => parseDeckFile(text, 'bad.csv')).toThrow(DeckImportError);
  });

  it('export berisi file yang sama dengan CLI, plus kata buatan sendiri', async () => {
    const repositories = await openRepositories(seedFiles(), freshName());
    await repositories.vocabulary.addCard({ lesson: 1, ja: 'そら', idn: 'langit', jaVariants: ['そら'], idVariants: ['langit'] });
    await repositories.unitProgress.setFlag('intro', '1');
    const files = unzipSync(await exportProgressZip(repositories));
    expect(Object.keys(files).sort()).toEqual([
      'grammar-attempts.csv',
      'grammar-mistakes.json',
      'grammar-stats.csv',
      'listening-progress.csv',
      'manifest.json',
      'my-words.csv',
      'onboarding-flags.json',
      'quiz-sessions.json',
      'settings.json',
      'unit-progress.csv',
      'word-stats.csv',
    ]);
    expect(strFromU8(files['my-words.csv'] as Uint8Array)).toContain('そら');
    expect(JSON.parse(strFromU8(files['onboarding-flags.json'] as Uint8Array))).toEqual({ intro: '1' });
  });
});

describe('help', () => {
  it('pencarian menyaring topik dan baris membuka halamannya', async () => {
    const app = setup('/help');
    const search = await screen.findByRole('textbox', { name: 'Search help' });
    fireEvent.change(search, { target: { value: 'import deck' } });
    expect(screen.queryByText('Start a quiz')).toBeNull();
    await click(/Import a deck/);
    await vi.waitFor(() => expect(app.router.state.location.pathname).toBe('/settings'));
  });
});
