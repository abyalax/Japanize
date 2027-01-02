import type { RouteId } from '@japanize/router';
import { buildRoute } from '../features/grammar/routes/build.route.js';
import { polaRoute } from '../features/grammar/routes/pola.route.js';
import { translateRoute } from '../features/grammar/routes/translate.route.js';
import { kanaRoute } from '../features/kana/routes/kana.route.js';
import { learnRoute } from '../features/learn/routes/learn.route.js';
import { listeningRoute } from '../features/listening/routes/listening.route.js';
import { kanaquizRoute } from '../features/quiz/routes/kanaquiz.route.js';
import { quizRoute } from '../features/quiz/routes/quiz.route.js';
import { searchRoute } from '../features/search/routes/search.route.js';
import { settingsRoute } from '../features/settings/routes/settings.route.js';
import { gstatsRoute } from '../features/statistics/routes/gstats.route.js';
import { statsRoute } from '../features/statistics/routes/stats.route.js';
import { wordsRoute } from '../features/words/routes/words.route.js';
import { dashboardRoute } from './routes/dashboard.route.js';
import { helpRoute } from './routes/help.route.js';
import { historyRoute } from './routes/history.route.js';
import { patternsRoute } from './routes/patterns.route.js';
import { grammarRoute, kanjiRoute, reviewRoute, sentencesRoute } from './routes/preview.route.js';
import { weakRoute } from './routes/weak.route.js';
import type { CliRoute } from './types.js';

/** One entry per route id: a missing screen fails typecheck. */
export const CLI_ROUTES: Record<RouteId, CliRoute> = {
  dashboard: dashboardRoute,
  words: wordsRoute,
  sentences: sentencesRoute,
  kana: kanaRoute,
  kanaquiz: kanaquizRoute,
  kanji: kanjiRoute,
  grammar: grammarRoute,
  review: reviewRoute,
  stats: statsRoute,
  settings: settingsRoute,
  help: helpRoute,
  quiz: quizRoute,
  weak: weakRoute,
  history: historyRoute,
  patterns: patternsRoute,
  build: buildRoute,
  translate: translateRoute,
  gstats: gstatsRoute,
  pola: polaRoute,
  learn: learnRoute,
  search: searchRoute,
  listening: listeningRoute,
};
