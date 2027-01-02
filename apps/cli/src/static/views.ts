/**
 * Data layar read-only sebagai objek JSON. Tiap fungsi memuat data dari sumber yang sama dengan layar
 * Ink padanannya (apps/cli/src/screens/*), tanpa pemformatan/paging.
 */
import {
  lessonProgress,
  newPatternStat,
  patternErrorRate,
  type Rng,
  summarizeMistakes,
  weakestPatternsFirst,
  weeklySummary,
} from '@japanize/core';
import {
  type DB,
  getCardRecords,
  getCards,
  getGrammarMistakes,
  getLessonSummaries,
  getListeningProgress,
  getPatternStats,
  getRecentSessions,
  loadSettings,
} from '@japanize/database';
import type { ProgressState } from '@japanize/hooks';
import { filterTracks } from '@japanize/listening';
import { type Deck, deckSize, lessonNumbers } from '@japanize/shared';
import { registry } from '../commands/commands.js';
import type { StatsRequest } from '../commands/types.js';
import { createCliDashboard } from '../dashboard/index.js';
import { loadGrammar } from '../shared/lib/grammar.js';
import { loadLibrary } from '../shared/lib/listeningLibrary.js';
import { buildPolaSession, loadPolaBank } from '../shared/lib/pola.js';

export interface ViewEnv {
  db: DB;
  progress: ProgressState;
  now: () => Date;
  deck: Deck | null;
  deckError: string | null;
  dataDir: string | null;
  appRoot: string;
}

const WEAK_LIMIT = 10;

/** Satu simpul pohon perintah (termasuk sub-perintah) sebagai data; juga dipakai `--list`. */
export function commandInfo(c: ReturnType<typeof registry.all>[number]): Record<string, unknown> {
  return {
    name: c.name,
    path: [...c.path],
    depth: c.path.length - 1,
    usage: c.usage,
    summary: c.summary,
    aliases: [...c.aliases],
    group: c.group,
    runnable: c.handler !== undefined,
    subcommands: c.subcommands.map((s) => s.name),
  };
}

export function helpView(): Record<string, unknown> {
  return {
    kind: 'help',
    commands: registry.all().map(commandInfo),
  };
}

export function dashboardView(env: ViewEnv): Record<string, unknown> {
  const cards = getCards(env.db);
  return {
    kind: 'dashboard',
    dataDir: env.dataDir,
    deck: env.deck
      ? {
          root: env.deck.root,
          csvFile: env.deck.csvFile,
          lessons: lessonNumbers(env.deck).length,
          words: deckSize(env.deck),
          problems: env.deck.problems,
        }
      : null,
    deckError: env.deckError,
    cardCount: cards.length,
    lessonCount: new Set(cards.map((c) => c.lesson)).size,
    dueCount: env.progress.stats.dueCount(cards, env.now()),
  };
}

export function wordsView(env: ViewEnv, lesson: number | null): Record<string, unknown> {
  const summaries = getLessonSummaries(env.db);
  if (lesson === null) {
    return {
      kind: 'words',
      lesson: null,
      totalWords: summaries.reduce((n, s) => n + s.cardCount, 0),
      lessons: summaries,
    };
  }
  const records = lesson === -1 ? getCardRecords(env.db) : getCardRecords(env.db, [lesson]);
  return {
    kind: 'words',
    lesson,
    found: records.length > 0,
    count: records.length,
    words: records.map(({ card, source }) => ({
      lesson: card.lesson,
      index: card.index,
      ja: card.ja,
      idn: card.idn,
      source,
    })),
  };
}

export function weakView(env: ViewEnv, limit: number): Record<string, unknown> {
  const weak = env.progress.weakCards(getCards(env.db), limit);
  return {
    kind: 'weak',
    limit,
    words: weak.map((w) => ({
      lesson: w.card.lesson,
      index: w.card.index,
      ja: w.card.ja,
      idn: w.card.idn,
      seen: w.seen,
      wrong: w.wrong,
      correct: w.seen - w.wrong,
      weakness: w.weakness,
    })),
  };
}

export function historyView(env: ViewEnv, limit: number): Record<string, unknown> {
  return { kind: 'history', limit, sessions: getRecentSessions(env.db, limit) };
}

export function settingsView(env: ViewEnv): Record<string, unknown> {
  return { kind: 'settings', settings: { ...loadSettings(env.db) } };
}

/**
 * Sama dengan view-model dashboard interaktif (P7.7.1). Tanpa nama report, field lama /stats
 * (totals, lessons, week, weak, sessions) tetap disertakan supaya skrip yang sudah ada tidak rusak.
 */
export function statsView(env: ViewEnv, request: StatsRequest = {}): Record<string, unknown> {
  const { progress, db, dataDir, appRoot, now } = env;
  const dashboard = createCliDashboard({ db, dataDir, appRoot, now, period: request.period });
  const report = request.report ?? 'overview';
  const view = {
    kind: 'stats',
    ...dashboard.toJSON(report),
    header: dashboard.profile(),
  };
  if (request.report) return view;
  const cards = getCards(db);
  const at = now();
  return {
    ...view,
    totals: progress.totals,
    lessons: lessonProgress(cards, (key) => progress.stats.get(key)),
    week: weeklySummary(progress.recentAnswers, at, 7, at.getTimezoneOffset()),
    dueCount: progress.stats.dueCount(cards, at),
    weak: weakView(env, WEAK_LIMIT).words,
    sessions: progress.sessions,
  };
}

/** Daftar saja: transkrip tidak ikut supaya keluarannya ringkas. */
export function listeningView(env: ViewEnv, lesson?: number): Record<string, unknown> {
  const library = loadLibrary(env.dataDir, env.appRoot);
  const progress = getListeningProgress(env.db);
  return {
    kind: 'listening',
    dir: library.dir,
    error: library.error,
    warnings: library.warnings,
    lesson: lesson ?? null,
    tracks: filterTracks(library.tracks, { lesson }).map((t) => ({
      id: t.id,
      lesson: t.lesson ?? null,
      section: t.section ?? null,
      title: t.title?.id ?? null,
      plays: progress[t.id]?.plays ?? 0,
    })),
  };
}

export function patternsView(env: ViewEnv, patternId?: string): Record<string, unknown> {
  const patterns = loadGrammar(env.db, env.dataDir);
  const selected = patternId ? patterns.find((p) => p.id === patternId) : undefined;
  if (selected) return { kind: 'patterns', pattern: selected };
  return {
    kind: 'patterns',
    count: patterns.length,
    patterns: patterns.map((p) => ({
      id: p.id,
      title: p.title,
      level: p.level,
      formula: p.formula,
      examples: p.examples.length,
    })),
  };
}

export function gstatsView(env: ViewEnv): Record<string, unknown> {
  const patterns = loadGrammar(env.db, env.dataDir);
  const titles = new Map(patterns.map((p) => [p.id, p.title] as const));
  const byId = new Map(getPatternStats(env.db).map((s) => [s.patternId, s] as const));
  const all = patterns.map((p) => byId.get(p.id) ?? newPatternStat(p.id));
  const log = getGrammarMistakes(env.db, { limit: 500 });
  return {
    kind: 'gstats',
    patterns: weakestPatternsFirst(all).map((s) => ({
      ...s,
      title: titles.get(s.patternId) ?? s.patternId,
      accuracy: s.seen > 0 ? Math.round((1 - patternErrorRate(s)) * 100) : null,
    })),
    mistakes: summarizeMistakes(log),
    recent: log.slice(0, 5),
  };
}

/**
 * Pratinjau latihan pola (/kalimat) untuk runner statis: soal dan kunci jawabannya, tanpa menjawab.
 * Galat data dilaporkan sebagai `error` agar langkah tetap berstatus jelas.
 */
export function polaView(
  dataDir: string | null,
  params: { polaId?: number; count?: number; lesson?: number },
  rng: Rng,
): Record<string, unknown> {
  try {
    const session = buildPolaSession(loadPolaBank(dataDir), { ...params, rng });
    return {
      kind: 'pola',
      skipped: session.skipped,
      exercises: session.exercises.map((ex) => ({
        pola: ex.sentence.polaId,
        topic: ex.sentence.topic,
        variant: ex.sentence.variantName,
        prompt: ex.prompt,
        answer: ex.sentence.sentence,
        accepted: ex.accepted,
      })),
    };
  } catch (err) {
    return { kind: 'pola', error: (err as Error).message };
  }
}
