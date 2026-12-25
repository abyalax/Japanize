import type { loadSettings } from '@japanize/database';
import { Box, Text, type useStdout } from 'ink';
import { CommandPalette } from '../components/command/CommandPalette';
import { Header } from '../components/Header';
import { StatusBar } from '../components/StatusBar';
import { RightSidebar } from '../components/sidebar/RightSidebar.js';
import { contentHeightForRows, LOG_SLOT_LINES } from '../lib/layout';
import { RenderScreen, type RenderScreenProps } from './RenderScreen';

interface RenderAppLayoutProps extends Omit<RenderScreenProps, 'contentWidth' | 'hideRomaji'> {
  stdout: ReturnType<typeof useStdout>['stdout'];
  settings: ReturnType<typeof loadSettings>;
  setPaletteOpen: (open: boolean) => void;
  handleSubmit: (line: string) => void;
  sidebarVisible: boolean;
  sidebarFocused: boolean;
  blurSidebar: () => void;
  setInputFocused: (focused: boolean) => void;
}

export function RenderAppLayout({
  stdout,
  settings,
  cards,
  lessonCount,
  screen,
  app,
  vocab,
  progress,
  wordsLesson,
  cardsVersion,
  session,
  grammarView,
  limit,
  handleQuizFinish,
  learnHost,
  startQuiz,
  setScreen,
  setCapturing,
  paletteOpen,
  setPaletteOpen,
  log,
  ctx,
  audio,
  handleSubmit,
  sidebarVisible,
  sidebarFocused,
  blurSidebar,
  setInputFocused,
}: RenderAppLayoutProps) {
  const columns = stdout.columns ?? 80;
  const rows = stdout.rows ?? 24;
  const contentHeight = contentHeightForRows(rows);
  const sidebarWidth = columns >= 72 ? 25 : columns >= 50 ? 19 : 14;
  const showPalette = (screen === 'dashboard' || paletteOpen) && screen !== 'quiz';
  // While the sidebar has focus, keys belong to it and not to the palette or the screen.
  const sidebarActive = sidebarVisible && sidebarFocused && screen !== 'quiz';
  return (
    <Box flexDirection="column" height={stdout.rows}>
      <Header dataDir={settings.dataDir} cardCount={cards.length} lessonCount={lessonCount} settings={settings} />
      <Box flexDirection="row" height={contentHeight} flexShrink={1} overflow="hidden">
        <Box
          flexDirection="column"
          flexGrow={1}
          overflow="hidden"
          width={Math.max(1, columns - (sidebarVisible ? sidebarWidth : 0))}
        >
          <Box flexDirection="column" flexGrow={1} overflow="hidden">
            {/* Let screen content contract so the dashboard palette stays pinned after it. */}
            <Box flexDirection="column" flexGrow={1} flexShrink={1}>
              <RenderScreen
                screen={screen}
                hideRomaji={settings.hideRomaji}
                app={app}
                vocab={vocab}
                progress={progress}
                cards={cards}
                wordsLesson={wordsLesson}
                contentWidth={Math.max(1, columns - (sidebarVisible ? sidebarWidth : 0))}
                cardsVersion={cardsVersion}
                session={session}
                grammarView={grammarView}
                limit={limit}
                handleQuizFinish={handleQuizFinish}
                learnHost={learnHost}
                startQuiz={startQuiz}
                setScreen={setScreen}
                setCapturing={setCapturing}
                paletteOpen={paletteOpen || sidebarActive}
                log={log}
                lessonCount={lessonCount}
                ctx={ctx}
                audio={audio}
                setInputFocused={setInputFocused}
              />
            </Box>
            {showPalette && screen === 'dashboard' && (
              <Box flexDirection="column" flexShrink={0}>
                <CommandPalette
                  onSubmit={handleSubmit}
                  onCancel={() => setPaletteOpen(false)}
                  open={showPalette}
                  focused={!sidebarActive}
                  ctx={ctx}
                  screen={screen}
                  suggestionPlacement="below"
                />
              </Box>
            )}
          </Box>
          {showPalette && screen !== 'dashboard' && (
            <Box flexDirection="column" flexShrink={0}>
              <CommandPalette
                onSubmit={handleSubmit}
                onCancel={() => setPaletteOpen(false)}
                open={showPalette}
                focused={!sidebarActive}
                ctx={ctx}
                screen={screen}
                suggestionPlacement="above"
              />
            </Box>
          )}
        </Box>
        {sidebarVisible && (
          <RightSidebar
            screen={screen}
            width={sidebarWidth}
            height={contentHeight}
            enabled={sidebarActive}
            clickable={screen !== 'quiz'}
            onNavigate={(destination) => {
              setScreen(destination);
              blurSidebar();
            }}
            onBlur={blurSidebar}
            onOpenCommands={() => {
              blurSidebar();
              setPaletteOpen(true);
            }}
          />
        )}
      </Box>
      {screen !== 'quiz' && (
        <Box paddingX={1} height={LOG_SLOT_LINES} flexShrink={0} overflow="hidden">
          {log.length > 0 && <Text dimColor>{`› ${log[log.length - 1]}`}</Text>}
        </Box>
      )}
      <StatusBar
        cardCount={cards.length}
        lessonCount={lessonCount}
        dataDir={app.dataDir}
        settings={settings}
        width={columns}
        sidebarVisible={sidebarVisible}
      />
    </Box>
  );
}
