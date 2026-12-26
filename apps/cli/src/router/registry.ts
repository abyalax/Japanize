import type { RouteId } from '@japanize/router';
import { buildRoute } from './routes/build.route.js';
import { dashboardRoute } from './routes/dashboard.route.js';
import { gstatsRoute } from './routes/gstats.route.js';
import { helpRoute } from './routes/help.route.js';
import { historyRoute } from './routes/history.route.js';
import { kanaRoute } from './routes/kana.route.js';
import { kanaquizRoute } from './routes/kanaquiz.route.js';
import { learnRoute } from './routes/learn.route.js';
import { patternsRoute } from './routes/patterns.route.js';
import { polaRoute } from './routes/pola.route.js';
import { grammarRoute, kanjiRoute, reviewRoute, sentencesRoute } from './routes/preview.route.js';
import { quizRoute } from './routes/quiz.route.js';
import { searchRoute } from './routes/search.route.js';
import { settingsRoute } from './routes/settings.route.js';
import { statsRoute } from './routes/stats.route.js';
import { translateRoute } from './routes/translate.route.js';
import { weakRoute } from './routes/weak.route.js';
import { wordsRoute } from './routes/words.route.js';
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
};
