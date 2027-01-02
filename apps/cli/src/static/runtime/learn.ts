import { createLearn } from '../../features/onboarding/engine.js';
import { LearnHost as Host, type LearnHost, type LearnIntent } from '../../features/onboarding/host.js';
import { briefingJson as briefingOf } from '../../features/onboarding/views';
import { learnView, levelView, pathView, welcomeJson } from '../../features/onboarding/views.js';
import { UsageError } from '../../shared/lib/quiz.js';
import type { RuntimeClock } from '../clock.js';
import type { StepResult } from '../types.js';
import type { RuntimeStore } from './store.js';

/** Engine onboarding runner statis: satu per runtime, memakai database dan jam yang sama. */
export class LearnService {
  private cache: LearnHost | null = null;

  constructor(
    private readonly store: RuntimeStore,
    private readonly appRoot: string,
    private readonly clock: RuntimeClock,
  ) {}

  get(): { engine: LearnHost['engine']; host: LearnHost } {
    if (!this.cache) {
      const { engine, source } = createLearn({
        db: this.store.db,
        dataDir: () => this.store.dataDir,
        appRoot: this.appRoot,
        now: () => this.clock.now(),
      });
      this.cache = new Host(engine, source);
    }
    // Deck/folder data bisa berubah antar langkah (/data, /import): hitung ulang daftar unit.
    this.cache.invalidate();
    return { engine: this.cache.engine, host: this.cache };
  }

  /** Intent yang cukup menampilkan layar (tanpa menjalankan sesi). */
  respond(intent: LearnIntent, result: StepResult): void {
    const { engine, host } = this.get();
    if (intent.type === 'reset') {
      if (!intent.confirmed) throw new UsageError('Reset progres belajar butuh konfirmasi: tambahkan --yes.');
      engine.resetProgress();
      host.settle();
      result.logs.push('Progres belajar direset.');
      result.view = learnView(engine, { reset: true });
    } else if (intent.type === 'path') result.view = pathView(engine);
    else if (intent.type === 'welcome') result.view = welcomeJson(engine.welcome());
    else if (intent.type === 'level') result.view = levelView(engine);
    else if (intent.type === 'open') result.view = learnView(engine, { briefing: briefingOf(engine.briefing(intent.ref)) });
    else result.view = learnView(engine);
  }

  /**
   * Siapkan sesi launch. Mengembalikan baris perintah yang harus dijalankan dan kunci unit,
   * atau null bila tidak ada langkah yang bisa dijalankan (semua lulus / belum ada konten).
   */
  startSession(intent: LearnIntent, logs: string[]): { line: string; unit: string } | null {
    const { engine, host } = this.get();
    const launched: string[] = [];
    host.attach({
      run: async (line) => {
        launched.push(line);
      },
      navigate: () => {},
      log: (message) => logs.push(message),
    });
    // Runner tidak punya layar pengantar: bila belum selesai, pakai level bawaan lalu langsung mulai.
    const before = engine.state().name;
    if (before === 'welcome' || before === 'startChoice') engine.dispatch({ type: 'skip' });
    host.request(intent);
    // `open` berhenti di briefing (layar interaktif menunggu Enter); runner langsung menekan Mulai.
    if (engine.state().name === 'briefing') host.dispatch({ type: 'enter' });
    const link = host.link;
    const line = launched[0];
    if (!link || !line) {
      host.settle();
      return null;
    }
    return { line, unit: `${link.ref.track}:${link.ref.number}` };
  }
}
