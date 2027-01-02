/**
 * Adapter web untuk @japanize/onboarding (P13.1): unit dibaca dari repository, progres disimpan di IndexedDB,
 * dan sesi latihan yang dimulai dari halaman Learn ditautkan ke unitnya sampai pengguna meninggalkannya.
 */
import {
  createMemoryStore,
  createOnboarding,
  FLAG,
  type NextCard,
  type OnboardingEngine,
  type ResultView,
  type Step,
  type TrackProvider,
  type UnitInfo,
  type UnitProgress,
  type UnitRef,
} from '@japanize/onboarding';
import type { LearnPort } from '@japanize/router';
import { sampleSentence } from '@/lib/sentenceSample';
import type { LoadRepositories } from './repositories';
import type { Repositories } from './types';

/** Halaman latihan yang dibuka untuk sebuah unit. */
export type LearnLaunch =
  | { route: 'quiz'; params: { lesson: number; count: number } }
  | { route: 'build'; params: { patternId: string; count: number } }
  | { route: 'pola'; params: { lesson: number; count: number } };

export interface LearnOverview {
  next: NextCard | null;
  completed: boolean;
  steps: Step[];
  /** hasil sesi terakhir dari Learn, selama aplikasi belum dimuat ulang */
  last: ResultView | null;
  saveFailed: boolean;
}

async function loadUnits({ vocabulary, grammar, sentences, listening }: Repositories) {
  const [lessons, patterns, pola, words, tracks] = await Promise.all([
    vocabulary.getLessonSummaries(),
    grammar.getPatterns(),
    sentences.getPatterns(),
    sentences.getVocabulary(),
    listening.index(),
  ]);
  const unit = (track: string, number: number, title: string, itemCount: number, ready = itemCount > 0): UnitInfo => ({
    ref: { track, number },
    title,
    itemCount,
    ready,
    level: 'N5',
  });
  const polaLessons = [...new Set(pola.map((p) => p.lesson))].sort((a, b) => a - b);

  return {
    patterns,
    listeningLessons: new Set(tracks.flatMap((t) => (t.lesson ? [t.lesson] : []))),
    lesson: lessons.filter((l) => l.number >= 1).map((l) => unit('lesson', l.number, 'Vocabulary', l.cardCount)),
    grammar: patterns.map((p, i) => ({ ...unit('grammar', i + 1, p.title, p.examples.length), level: p.level })),
    sentences: polaLessons.map((lesson) => {
      const own = pola.filter((p) => p.lesson === lesson);
      const ready = own.some((p) => sampleSentence(p, words) !== null);
      return unit('sentences', lesson, `${own.length} sentence patterns`, own.length, ready);
    }),
  };
}

async function openEngine(repositories: Repositories) {
  const [units, progress] = await Promise.all([loadUnits(repositories), repositories.unitProgress.all()]);
  // `command` hanya penanda; halaman tujuan dibentuk oleh launchOf
  const provider = (id: 'lesson' | 'grammar' | 'sentences', label: string): TrackProvider => ({
    id,
    label,
    listUnits: () => units[id],
    launch: (ref) => ({ command: `${ref.track}:${ref.number}` }),
    // hanya unit kosakata yang punya pendamping menyimak
    listening: (ref) =>
      ref.track === 'lesson' && units.listeningLessons.has(ref.number) ? { command: `listening:${ref.number}` } : null,
  });
  // web belum punya pilihan level awal, jadi pengantar dianggap sudah dilihat
  const memory = createMemoryStore({ progress, flags: { [FLAG.seen]: '1' } });
  const changed: UnitProgress[] = [];
  const engine = createOnboarding({
    providers: [provider('lesson', 'Lesson'), provider('grammar', 'Grammar'), provider('sentences', 'Sentences')],
    store: {
      ...memory,
      save: (value) => {
        memory.save(value);
        changed.push(value);
      },
    },
  });
  const flush = async () => {
    for (const value of changed.splice(0)) await repositories.unitProgress.save(value);
  };
  return { engine, patterns: units.patterns, flush };
}

function launchOf(engine: OnboardingEngine, ref: UnitRef, patternIds: readonly string[]): LearnLaunch {
  const count = engine.briefing(ref).questions;
  if (ref.track === 'lesson') return { route: 'quiz', params: { lesson: ref.number, count } };
  if (ref.track === 'sentences') return { route: 'pola', params: { lesson: ref.number, count } };
  const patternId = patternIds[ref.number - 1];
  if (!patternId) throw new Error(`Unknown grammar unit: ${ref.number}`);
  return { route: 'build', params: { patternId, count } };
}

export class LearnHost implements LearnPort {
  private link: { ref: UnitRef; recorded: boolean } | null = null;
  /** antrean penyimpanan hasil, supaya halaman Learn membaca data terbaru */
  private writes: Promise<void> = Promise.resolve();
  private last: ResultView | null = null;
  private saveFailed = false;

  constructor(private readonly load: LoadRepositories) {}

  isLinked = (): boolean => this.link !== null;
  isRunning = (): boolean => this.link !== null;
  settle = (): void => {
    this.link = null;
  };

  async overview(): Promise<LearnOverview> {
    await this.writes;
    const { engine } = await openEngine(await this.load());
    const { next, completed } = engine.dashboard();
    return { next, completed, steps: engine.journey(), last: this.last, saveFailed: this.saveFailed };
  }

  /** Tandai unit sedang dikerjakan dan tautkan sesi berikutnya kepadanya. null bila unit belum tersedia. */
  async start(ref: UnitRef): Promise<LearnLaunch | null> {
    await this.writes;
    const { engine, patterns, flush } = await openEngine(await this.load());
    engine.dispatch({ type: 'open', ref });
    if (engine.dispatch({ type: 'enter' }).name !== 'running') return null;
    await flush();
    const launch = launchOf(
      engine,
      ref,
      patterns.map((p) => p.id),
    );
    this.link = { ref, recorded: false };
    return launch;
  }

  /** Dipanggil layar latihan saat selesai; diabaikan bila sesinya tidak dimulai dari Learn. */
  report(total: number, correct: number): void {
    const link = this.link;
    if (!link || link.recorded) return;
    link.recorded = true;
    const at = new Date().toISOString();
    this.writes = this.writes
      .then(async () => {
        const { engine, flush } = await openEngine(await this.load());
        const view = engine.recordResult({ ref: link.ref, total, correct, at });
        await flush();
        this.last = view;
        this.saveFailed = false;
      })
      .catch((error: unknown) => {
        console.error(error);
        this.saveFailed = true;
      });
  }
}
