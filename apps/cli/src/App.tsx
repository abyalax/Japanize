import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box, Text, useApp, useInput } from "ink";
import { useProgress, useVocabulary, type QuizOutcome } from "@japanize/hooks";
import { getCards, importDeck } from "@japanize/database";
import type { Question, QuizConfig, QuizRun } from "@japanize/core";
import { StatusBar } from "./components/StatusBar.js";
import { CommandPalette } from "./components/CommandPalette.js";
import { Dashboard } from "./screens/Dashboard.js";
import { Help } from "./screens/Help.js";
import { Quiz } from "./screens/Quiz.js";
import { Stats } from "./screens/Stats.js";
import { Words } from "./screens/Words.js";
import { registry, type CliCtx, type LastQuiz, type Screen } from "./lib/commands.js";
import { retryQuestions } from "./lib/quiz.js";
import type { AppContext } from "./lib/db.js";

export interface AppProps {
  app: AppContext;
}

interface QuizSession {
  /** berubah tiap sesi baru, supaya layar Quiz dibuat ulang (state bersih) */
  id: number;
  config: QuizConfig;
  questions: Question[];
}

export function App({ app }: AppProps): React.JSX.Element {
  const { exit } = useApp();
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [wordsLesson, setWordsLesson] = useState<number | null>(null);
  const [session, setSession] = useState<QuizSession | null>(null);
  /** naik tiap isi tabel cards berubah (import deck, /add, /edit, /rm) */
  const [cardsVersion, setCardsVersion] = useState(0);
  const lastQuiz = useRef<LastQuiz | null>(null);
  const sessionCounter = useRef(0);

  const vocab = useVocabulary(app.dataDir);
  const progress = useProgress(app.db);

  // Sinkronkan deck dari file ke SQLite begitu berhasil dimuat; kata buatan pengguna dipertahankan.
  const imported = useRef(false);
  useEffect(() => {
    if (vocab.deck && !imported.current) {
      importDeck(app.db, vocab.deck);
      imported.current = true;
      setCardsVersion((v) => v + 1);
      progress.refresh();
    }
  }, [vocab.deck, app.db, progress]);

  // Sumber kata untuk quiz/statistik adalah database (deck dari file + kata buatan pengguna).
  const cards = useMemo(() => getCards(app.db), [app.db, cardsVersion]);
  const lessonCount = useMemo(() => new Set(cards.map((c) => c.lesson)).size, [cards]);

  const startQuiz = useCallback((config: QuizConfig, questions: Question[]) => {
    sessionCounter.current += 1;
    setSession({ id: sessionCounter.current, config, questions });
    setScreen("quiz");
  }, []);

  const ctx: CliCtx = useMemo(
    () => ({
      app: Object.assign({}, app, { deck: vocab.deck }) as AppContext & { deck: typeof vocab.deck },
      progress,
      log: (message: string) => setLog((prev) => [...prev, message]),
      setScreen,
      exit,
      startQuiz,
      lastQuiz: () => lastQuiz.current,
      showWords: (lesson) => {
        setWordsLesson(lesson);
        setScreen("words");
      },
      showStats: () => {
        progress.refresh();
        setScreen("stats");
      },
      cardsChanged: () => {
        setCardsVersion((v) => v + 1);
        progress.refresh();
      },
    }),
    [app, vocab.deck, progress, exit, startQuiz],
  );

  const handleSubmit = useCallback(
    (line: string) => {
      setPaletteOpen(false);
      if (line.trim() === "/" || line.trim() === "") return;
      registry
        .dispatch(ctx, line)
        .catch((err: Error) => setLog((prev) => [...prev, `Error: ${err.message}`]));
    },
    [ctx],
  );

  const handleQuizFinish = useCallback(
    (run: QuizRun, outcome: QuizOutcome) => {
      progress.recordSession(run, outcome.summary);
      lastQuiz.current = { wrong: run.wrongQuestions(), config: run.config };
    },
    [progress],
  );

  // Layar Quiz mengelola inputnya sendiri (jawaban bisa memuat "/" atau "?"), jadi pintasan global dimatikan.
  useInput(
    (input, key) => {
      if (paletteOpen) return; // biarkan CommandPalette (ink-text-input) yang menangani
      if (input === "/" || input === ":") {
        setPaletteOpen(true);
        return;
      }
      if (input === "?") {
        setScreen("help");
        return;
      }
      if (key.escape) {
        setScreen("dashboard");
      }
    },
    { isActive: screen !== "quiz" },
  );

  const lastLog = log[log.length - 1];

  return (
    <Box flexDirection="column">
      <StatusBar cardCount={cards.length} lessonCount={lessonCount} dataDir={app.dataDir} />
      {screen === "dashboard" && <Dashboard deck={vocab.deck} deckError={vocab.error} log={log} />}
      {screen === "help" && <Help />}
      {screen === "words" && (
        <Words db={app.db} lesson={wordsLesson} version={cardsVersion} active={!paletteOpen} />
      )}
      {screen === "stats" && <Stats progress={progress} cards={cards} />}
      {screen === "quiz" && session && (
        <Quiz
          key={session.id}
          questions={session.questions}
          config={session.config}
          stats={progress.stats}
          onFinish={handleQuizFinish}
          onExit={() => setScreen("dashboard")}
          onRetry={(wrong) => startQuiz(session.config, retryQuestions(wrong, session.config))}
        />
      )}
      {screen !== "dashboard" && screen !== "quiz" && lastLog && (
        <Box paddingX={1} marginTop={1}>
          <Text dimColor>{`› ${lastLog}`}</Text>
        </Box>
      )}
      {paletteOpen && (
        <CommandPalette onSubmit={handleSubmit} onCancel={() => setPaletteOpen(false)} />
      )}
    </Box>
  );
}
