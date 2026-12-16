import React, { useCallback, useMemo, useState } from "react";
import { Box, useApp, useInput } from "ink";
import { useVocabulary } from "@japanize/hooks";
import { importDeck } from "@japanize/database";
import { StatusBar } from "./components/StatusBar.js";
import { CommandPalette } from "./components/CommandPalette.js";
import { Dashboard } from "./screens/Dashboard.js";
import { Help } from "./screens/Help.js";
import { registry, type CliCtx, type Screen } from "./lib/commands.js";
import type { AppContext } from "./lib/db.js";

export interface AppProps {
  app: AppContext;
}

export function App({ app }: AppProps): React.JSX.Element {
  const { exit } = useApp();
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  const vocab = useVocabulary(app.dataDir);

  // Simpan deck ke SQLite begitu berhasil dimuat (persistence Phase 1).
  const imported = React.useRef(false);
  React.useEffect(() => {
    if (vocab.deck && !imported.current) {
      importDeck(app.db, vocab.deck);
      imported.current = true;
    }
  }, [vocab.deck, app.db]);

  const ctx: CliCtx = useMemo(
    () => ({
      app: Object.assign({}, app, { deck: vocab.deck }) as AppContext & { deck: typeof vocab.deck },
      log: (message: string) => setLog((prev) => [...prev, message]),
      setScreen,
      exit,
    }),
    [app, vocab.deck, exit],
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

  useInput((input, key) => {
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
  });

  return (
    <Box flexDirection="column">
      <StatusBar cardCount={vocab.cardCount} lessonCount={vocab.lessonCount} dataDir={app.dataDir} />
      {screen === "dashboard" && <Dashboard deck={vocab.deck} deckError={vocab.error} log={log} />}
      {screen === "help" && <Help />}
      {paletteOpen && (
        <CommandPalette onSubmit={handleSubmit} onCancel={() => setPaletteOpen(false)} />
      )}
    </Box>
  );
}
