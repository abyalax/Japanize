/**
 * Implementasi port @japanize/dashboard (P7.5.1). Satu-satunya tempat yang mengenal core, database, dan
 * shared untuk dashboard; semuanya hanya membaca.
 */
import { lessonProgress, srs, weakness, wrongCount } from '@japanize/core';
import type { DashboardSources, DateRange, DeckStat, SessionRecord } from '@japanize/dashboard';
import { localDateKey } from '@japanize/dashboard';
import * as database from '@japanize/database';
import { cardKey, type WordStat } from '@japanize/shared';
import { loadGrammar } from '../shared/lib/grammar.js';

export interface AdapterEnv {
  db: database.DB;
  dataDir: string | null;
  tzOffsetMinutes: number;
}

const DAY_MS = 86_400_000;
const isCorrect = (verdict: string) => verdict === 'correct' || verdict === 'close';
const deckLabel = (lessons: string) => (lessons === 'all' ? 'All lessons' : `Lesson ${lessons}`);

/** mundur satu hari dari batas lokal supaya selisih zona waktu tidak memotong data */
const since = (range: DateRange) => new Date(Date.parse(`${range.from}T00:00:00Z`) - DAY_MS).toISOString();

function dayOf(iso: string, tz: number): string | undefined {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? undefined : localDateKey(new Date(time), tz);
}

const statsByKey = (db: database.DB) => new Map<string, WordStat>(database.getAllWordStats(db).map((s) => [s.cardKey, s]));

/** statistik kata yang kartunya masih ada; baris yatim tidak dihitung */
function liveStats(db: database.DB): WordStat[] {
  const stats = statsByKey(db);
  return database.getCards(db).flatMap((card) => {
    const found = stats.get(cardKey(card));
    return found ? [found] : [];
  });
}

const toRecord = (row: database.SessionPageRow): SessionRecord => {
  const summary = parseSummary(row.summary);
  return {
    id: String(row.id),
    startedAt: row.startedAt,
    deckLabel: deckLabel(row.lessons),
    mode: row.mode,
    total: summary.total,
    correct: summary.correct + summary.close,
    activeSeconds: summary.seconds,
  };
};

function profilePort({ db }: AdapterEnv): NonNullable<DashboardSources['profile']> {
  return {
    profile: () => ({
      displayName: database.getSettingValue(db, 'profile.name') || '',
      handle: database.getSettingValue(db, 'profile.handle') || undefined,
      level: database.getOnboardingFlag(db, 'startLevel') || undefined,
    }),
  };
}

function activityPort({ db, tzOffsetMinutes: tz }: AdapterEnv): NonNullable<DashboardSources['activity']> {
  return {
    activity(range) {
      const days = new Map<string, { date: string; track: string; answers: number; correct: number; seconds: number }>();
      const add = (iso: string, track: string, ok: boolean, seconds: number) => {
        const date = dayOf(iso, tz);
        if (!date || date < range.from || date > range.to) return;
        const key = `${date}|${track}`;
        const day = days.get(key) ?? { date, track, answers: 0, correct: 0, seconds: 0 };
        days.set(key, day);
        day.answers += 1;
        day.correct += ok ? 1 : 0;
        day.seconds += seconds;
      };
      for (const a of database.getAnswerLog(db, since(range))) add(a.answeredAt, 'lesson', isCorrect(a.verdict), a.seconds);
      for (const a of database.getGrammarAttemptsSince(db, since(range))) add(a.at, 'grammar', isCorrect(a.verdict), 0);
      return [...days.values()];
    },
    answerSpeed: (range) =>
      database.getAnswerLog(db, since(range)).flatMap((a) => {
        const date = dayOf(a.answeredAt, tz);
        if (!date || date < range.from || date > range.to) return [];
        // "fast recall" hanya menghitung jawaban yang tepat, bukan yang nyaris (§7)
        return [{ seconds: a.seconds, correct: a.verdict === 'correct', hints: a.hintsUsed }];
      }),
  };
}

function sessionsPort({ db }: AdapterEnv): NonNullable<DashboardSources['sessions']> {
  return {
    sessions: ({ limit, offset }) => database.getSessionPage(db, limit, offset).map(toRecord),
    count: () => database.countSessions(db),
    answers(sessionId) {
      const cards = new Map(database.getCards(db).map((c) => [cardKey(c), c]));
      return database.getSessionAnswers(db, Number(sessionId)).map((a) => {
        const card = cards.get(a.cardKey);
        return { label: card?.ja ?? a.cardKey, hint: card?.idn, verdict: a.verdict, seconds: a.seconds };
      });
    },
  };
}

function decksPort({ db }: AdapterEnv): NonNullable<DashboardSources['decks']> {
  return {
    decks(): DeckStat[] {
      const stats = statsByKey(db);
      return lessonProgress(database.getCards(db), (key) => stats.get(key)).map((l) => ({
        id: String(l.lesson),
        label: deckLabel(String(l.lesson)),
        cards: l.words,
        started: l.started,
        mastered: l.mastered,
        answers: l.answers,
        correct: Math.round((l.accuracy * l.answers) / 100),
      }));
    },
    weakItems(limit) {
      const stats = statsByKey(db);
      return database
        .getCards(db)
        .flatMap((card) => {
          const s = stats.get(cardKey(card));
          return s && wrongCount(s) > 0 ? [{ card, s }] : [];
        })
        .sort((a, b) => weakness(b.s) - weakness(a.s))
        .slice(0, limit)
        .map(({ card, s }) => ({ label: card.ja, hint: card.idn, seen: s.seen, correct: s.correct }));
    },
  };
}

function reviewPort({ db, tzOffsetMinutes: tz }: AdapterEnv): NonNullable<DashboardSources['review']> {
  return {
    dueNow: (now) => liveStats(db).filter((s) => srs.isDue(s, now)).length,
    dueByDay(from, days) {
      const today = localDateKey(from, tz);
      const last = localDateKey(new Date(from.getTime() + (days - 1) * DAY_MS), tz);
      const counts = new Map<string, number>();
      for (const s of liveStats(db)) {
        // yang sudah lewat jadwal dihitung di hari ini
        const date = srs.isDue(s, from) ? today : s.dueAt ? dayOf(s.dueAt, tz) : undefined;
        if (date && date >= today && date <= last) counts.set(date, (counts.get(date) ?? 0) + 1);
      }
      return [...counts].map(([date, count]) => ({ date, count }));
    },
    oldestOverdueDays(now) {
      const late = liveStats(db)
        .filter((s) => s.dueAt !== null && srs.isDue(s, now))
        .map((s) => now.getTime() - Date.parse(s.dueAt as string))
        .filter((ms) => !Number.isNaN(ms));
      return late.length ? Math.floor(Math.max(...late) / DAY_MS) : undefined;
    },
  };
}

function grammarPort({ db, dataDir }: AdapterEnv): NonNullable<DashboardSources['grammar']> {
  return {
    patterns() {
      const stats = new Map(database.getPatternStats(db).map((s) => [s.patternId, s]));
      return loadGrammar(db, dataDir).map((p) => ({
        id: p.id,
        title: p.title,
        seen: stats.get(p.id)?.seen ?? 0,
        correct: stats.get(p.id)?.correct ?? 0,
      }));
    },
    mistakesByKind() {
      const counts = new Map<string, number>();
      for (const m of database.getGrammarMistakes(db, { limit: Number.MAX_SAFE_INTEGER })) {
        counts.set(m.kind, (counts.get(m.kind) ?? 0) + 1);
      }
      return [...counts].map(([kind, count]) => ({ kind, count }));
    },
  };
}

function parseSummary(raw: string | null): { total: number; correct: number; close: number; seconds: number } {
  const empty = { total: 0, correct: 0, close: 0, seconds: 0 };
  if (!raw) return empty;
  try {
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

export function createSources(env: AdapterEnv): DashboardSources {
  return {
    profile: profilePort(env),
    activity: activityPort(env),
    sessions: sessionsPort(env),
    decks: decksPort(env),
    review: reviewPort(env),
    grammar: grammarPort(env),
  };
}
