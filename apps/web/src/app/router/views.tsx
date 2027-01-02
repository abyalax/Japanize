import { ROUTE_IDS, type RouteId, type RouteViews } from '@japanize/router';
import { type ComponentType, lazy } from 'react';
import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { Dashboard } from '@/features/dashboard/screens/Dashboard';

/** Satu chunk per layar; dashboard ikut bundle utama karena selalu jadi layar pertama. */
const screen = (load: () => Promise<ComponentType>): ComponentType => lazy(async () => ({ default: await load() }));

const Build = screen(async () => (await import('@/features/grammar/screens/Build')).Build);
const GrammarHub = screen(async () => (await import('@/features/grammar/screens/GrammarHub')).GrammarHub);
const GrammarStats = screen(async () => (await import('@/features/grammar/screens/GrammarStats')).GrammarStats);
const Help = screen(async () => (await import('@/features/help/screens/Help')).Help);
const History = screen(async () => (await import('@/features/progress/screens/History')).History);
const Kana = screen(async () => (await import('@/features/characters/screens/Kana')).Kana);
const KanaQuiz = screen(async () => (await import('@/features/characters/screens/KanaQuiz')).KanaQuiz);
const Kanji = screen(async () => (await import('@/features/characters/screens/Kanji')).Kanji);
const Learn = screen(async () => (await import('@/features/learn/screens/Learn')).Learn);
const Listening = screen(async () => (await import('@/features/listening/screens/Listening')).Listening);
const Patterns = screen(async () => (await import('@/features/grammar/screens/Patterns')).Patterns);
const Pola = screen(async () => (await import('@/features/grammar/screens/Pola')).Pola);
const Quiz = screen(async () => (await import('@/features/quiz/screens/Quiz')).Quiz);
const Review = screen(async () => (await import('@/features/progress/screens/Review')).Review);
const Search = screen(async () => (await import('@/features/search/screens/Search')).Search);
const Sentences = screen(async () => (await import('@/features/sentences/screens/Sentences')).Sentences);
const Settings = screen(async () => (await import('@/features/settings/screens/Settings')).Settings);
const Stats = screen(async () => (await import('@/features/progress/screens/Stats')).Stats);
const Translate = screen(async () => (await import('@/features/grammar/screens/Translate')).Translate);
const Weak = screen(async () => (await import('@/features/progress/screens/Weak')).Weak);
const Words = screen(async () => (await import('@/features/words/screens/Words')).Words);

/** Route yang sudah punya layar sendiri; sisanya placeholder. */
const SCREENS: Partial<Record<RouteId, ComponentType>> = {
  dashboard: Dashboard,
  quiz: Quiz,
  words: Words,
  search: Search,
  settings: Settings,
  review: Review,
  stats: Stats,
  weak: Weak,
  history: History,
  grammar: GrammarHub,
  patterns: Patterns,
  build: Build,
  translate: Translate,
  pola: Pola,
  gstats: GrammarStats,
  kana: Kana,
  kanaquiz: KanaQuiz,
  kanji: Kanji,
  learn: Learn,
  sentences: Sentences,
  help: Help,
  listening: Listening,
};

function placeholder(id: RouteId): ComponentType {
  return () => <PlaceholderScreen key={id} id={id} />;
}

export const views = Object.fromEntries(ROUTE_IDS.map((id) => [id, SCREENS[id] ?? placeholder(id)])) as RouteViews;
