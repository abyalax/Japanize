// jscpd:ignore-start
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { createAppRouter } from '@/app/router/createAppRouter';
import { createRepositoryLoader, openRepositories } from '@/data/repositories';
import { seedFiles } from './seedFiles';

// jscpd:ignore-end

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

let counter = 0;
function setup(entry = '/quiz?session=1&lesson=1&count=2') {
  const name = `quiz-${++counter}`;
  const data = createRepositoryLoader(() => openRepositories(seedFiles(), name));
  const app = createAppRouter({ create: (routes) => createMemoryRouter(routes, { initialEntries: [entry] }) });
  render(<App app={app} data={data} />);
  return { ...app, data };
}

const click = async (name: string | RegExp) => {
  const element = await screen.findByRole('button', { name });
  await act(async () => {
    fireEvent.click(element);
  });
};
const press = async (key: string) => {
  await act(async () => {
    fireEvent.keyDown(window, { key });
  });
};
const answers = () => screen.getAllByRole('button').filter((button) => button.classList.contains('answer-btn'));
/** `act` kosong: listener tombol angka dipasang di effect, tunggu sampai terpasang. */
const ready = async () => {
  await screen.findByRole('progressbar', { name: 'Progres kuis' });
  await act(async () => {});
};

/** Pilih jawaban pertama di setiap soal sampai layar hasil. */
async function finish(total: number) {
  for (let index = 0; index < total; index++) {
    await press('1');
    await click(index + 1 === total ? 'Lihat hasil' : 'Soal berikutnya');
  }
}

describe('quiz', () => {
  it('menjawab memberi umpan balik dan mengunci semua pilihan', async () => {
    setup();
    await ready();
    expect(answers()).toHaveLength(4);
    await press('2');
    expect(screen.getByRole('status').textContent).toMatch(/Benar!|Belum tepat\./);
    expect(answers().every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
    expect(answers().filter((button) => button.classList.contains('correct'))).toHaveLength(1);
  });

  it('selesai menampilkan ringkasan dan menyimpan sesi', async () => {
    const app = setup();
    await ready();
    await finish(2);
    expect(screen.getByText('Sesi Selesai')).toBeTruthy();
    await vi.waitFor(async () => {
      const [session] = await (await app.data()).stats.getRecentSessions(1);
      expect(session).toMatchObject({ mode: 'choice', lessons: '1', summary: { total: 2 } });
    });
  });

  it('latih ulang hanya berisi soal yang salah', async () => {
    // Math.random tetap = urutan soal dan pilihan sama di setiap jalannya tes
    vi.spyOn(Math, 'random').mockReturnValue(0);
    setup();
    await ready();
    await finish(2);
    const missed = screen.getAllByRole('listitem').length;
    expect(missed).toBeGreaterThan(0);
    await click('Ulangi yang salah');
    await ready();
    expect(screen.getByText(`1 / ${missed}`)).toBeTruthy();
    vi.restoreAllMocks();
  });

  it('Practice Again memulai sesi baru', async () => {
    const app = setup();
    await ready();
    await finish(2);
    await click('Latihan lagi');
    await ready();
    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect(app.router.state.location.search).not.toContain('session=1&');
  });

  it('keluar di tengah sesi minta konfirmasi', async () => {
    const app = setup();
    await ready();
    await click(/Keluar dari sesi/);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    await press('1');
    expect(screen.queryByRole('status')).toBeNull();
    await click('Keluar');
    expect(app.router.state.location.pathname).toBe('/');
  });

  it('pelajaran tanpa kata menampilkan keadaan kosong', async () => {
    setup('/quiz?session=1&lesson=999');
    expect(await screen.findByText('Tidak ada soal untuk pilihan ini.')).toBeTruthy();
  });

  it('tombol dengar hanya ada bila perangkat punya suara ja-JP', async () => {
    setup();
    await ready();
    await press('1');
    expect(screen.queryByRole('button', { name: 'Dengarkan' })).toBeNull();
    cleanup();

    const speak = vi.fn();
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => [{ lang: 'ja-JP' }],
      addEventListener: () => {},
      removeEventListener: () => {},
      cancel: () => {},
      speak,
    });
    vi.stubGlobal('SpeechSynthesisUtterance', class {});
    setup();
    await ready();
    // arah meaning-ja: tombol baru muncul setelah menjawab
    expect(screen.queryByRole('button', { name: 'Dengarkan' })).toBeNull();
    await press('1');
    await click('Dengarkan');
    expect(speak).toHaveBeenCalledOnce();
  });
});
