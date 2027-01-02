/**
 * Sumber konten untuk adapter onboarding (P6.3): daftar unit per track, dibaca dari database (lesson),
 * grammar.json (grammar) dan lesson.json (sentences). Hasilnya di-memoize karena engine memanggil
 * `listUnits()` pada setiap pembacaan; `invalidate()` dipanggil saat deck/folder data berubah.
 */
import { type DB, getLessonSummaries } from '@japanize/database';
import type { JlptLevel, UnitInfo } from '@japanize/onboarding';
import { loadGrammar } from '../../shared/lib/grammar.js';
import { loadLibrary } from '../../shared/lib/listeningLibrary.js';
import { buildPolaSession, loadPolaBank } from '../../shared/lib/pola.js';
import { type Curriculum, loadCurriculum, orderByManifest } from './curriculum.js';

export interface ContentEnv {
  db: DB;
  /** folder data aktif; dibaca ulang setiap kali cache dibangun */
  dataDir: () => string | null;
  appRoot: string;
}

/** Level bawaan untuk lesson dan sentences selama belum ada manifest kurikulum (data sample semuanya N5). */
export const DEFAULT_LEVEL: JlptLevel = 'N5';

export interface GrammarContent {
  units: UnitInfo[];
  /** id pola untuk unit ke-N ada di indeks N-1 (1 pola = 1 unit, urutan seed) */
  patternIds: string[];
}

export class ContentSource {
  private curriculumCache: Curriculum | null = null;
  private lessonCache: UnitInfo[] | null = null;
  private grammarCache: GrammarContent | null = null;
  private sentencesCache: UnitInfo[] | null = null;
  private listeningCache: Set<number> | null = null;

  constructor(private readonly env: ContentEnv) {}

  /** Buang semua cache (deck diimpor ulang, folder data diganti, kata ditambah/dihapus). */
  invalidate(): void {
    this.curriculumCache = null;
    this.lessonCache = null;
    this.grammarCache = null;
    this.sentencesCache = null;
    this.listeningCache = null;
  }

  /** Pelajaran yang punya audio listening. */
  listeningLessons(): ReadonlySet<number> {
    this.listeningCache ??= new Set(
      loadLibrary(this.env.dataDir(), this.env.appRoot).tracks.flatMap((t) => (t.lesson ? [t.lesson] : [])),
    );
    return this.listeningCache;
  }

  private curriculum(): Curriculum {
    this.curriculumCache ??= loadCurriculum(this.env.dataDir());
    return this.curriculumCache;
  }

  lessons(): UnitInfo[] {
    if (this.lessonCache) return this.lessonCache;
    this.lessonCache = getLessonSummaries(this.env.db)
      .filter((l) => l.number >= 1)
      .map((l) => ({
        ref: { track: 'lesson', number: l.number },
        title: 'Kosakata',
        itemCount: l.cardCount,
        ready: l.cardCount > 0,
        level: this.curriculum().levels.lesson.get(l.number) ?? DEFAULT_LEVEL,
      }));
    return this.lessonCache;
  }

  grammar(): GrammarContent {
    if (this.grammarCache) return this.grammarCache;
    let content: GrammarContent = { units: [], patternIds: [] };
    try {
      const { levels, grammarOrder } = this.curriculum();
      const patterns = orderByManifest(loadGrammar(this.env.db, this.env.dataDir()), grammarOrder);
      content = {
        patternIds: patterns.map((p) => p.id),
        units: patterns.map((p, i) => ({
          ref: { track: 'grammar', number: i + 1 },
          title: p.title,
          itemCount: p.examples.length,
          ready: p.examples.length > 0,
          level: levels.grammar.get(i + 1) ?? p.level,
        })),
      };
    } catch {
      // grammar.json rusak atau tidak ada: track kosong, bukan galat (konten tidak wajib lengkap)
    }
    this.grammarCache = content;
    return content;
  }

  sentences(): UnitInfo[] {
    if (this.sentencesCache) return this.sentencesCache;
    let units: UnitInfo[] = [];
    try {
      const bank = loadPolaBank(this.env.dataDir());
      const perLesson = new Map<number, number>();
      for (const pola of bank.pola) {
        if (Number.isInteger(pola.lesson) && pola.lesson >= 1) perLesson.set(pola.lesson, (perLesson.get(pola.lesson) ?? 0) + 1);
      }
      units = [...perLesson.entries()]
        .sort(([a], [b]) => a - b)
        .map(([lesson, polaCount]) => ({
          ref: { track: 'sentences', number: lesson },
          title: `Kalimat dari ${polaCount} pola`,
          itemCount: polaCount,
          ready: canGenerate(bank, lesson),
          level: this.curriculum().levels.sentences.get(lesson) ?? DEFAULT_LEVEL,
        }));
    } catch {
      // lesson.json / kosakata.csv tidak ada atau tidak valid: track kosong
    }
    this.sentencesCache = units;
    return units;
  }
}

/** Unit sentences siap bila minimal satu varian pola di lesson itu bisa dibuat dari kosakata yang ada. */
function canGenerate(bank: ReturnType<typeof loadPolaBank>, lesson: number): boolean {
  try {
    return buildPolaSession(bank, { lesson, count: 1, rng: () => 0 }).exercises.length > 0;
  } catch {
    return false;
  }
}
