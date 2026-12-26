import { Box, Text } from 'ink';
import { Outlet } from 'react-router';
import { CommandPalette } from '../components/command/CommandPalette.js';
import { Header } from '../components/Header.js';
import { StatusBar } from '../components/StatusBar.js';
import { RightSidebar } from '../components/sidebar/RightSidebar.js';
import { contentHeightForRows, LOG_SLOT_LINES } from '../lib/layout.js';
import { useServices } from '../shell/services.js';

/** Root route component: header, the active screen (<Outlet />), palette, sidebar and footer. */
export function RenderAppLayout() {
  const {
    stdout,
    settings,
    cards,
    lessonCount,
    screen,
    meta,
    app,
    setScreen,
    paletteOpen,
    setPaletteOpen,
    log,
    ctx,
    handleSubmit,
    contentWidth,
    sidebarWidth,
    sidebarVisible,
    sidebarActive,
    blurSidebar,
  } = useServices();
  const columns = stdout.columns ?? 80;
  const rows = stdout.rows ?? 24;
  const contentHeight = contentHeightForRows(rows);
  const onDashboard = meta.keys === 'palette';
  const screenOwnsKeys = meta.keys === 'screen';
  const showPalette = (onDashboard || paletteOpen) && !screenOwnsKeys;
  return (
    <Box flexDirection="column" height={stdout.rows}>
      <Header dataDir={settings.dataDir} cardCount={cards.length} lessonCount={lessonCount} settings={settings} />
      <Box flexDirection="row" height={contentHeight} flexShrink={1} overflow="hidden">
        <Box flexDirection="column" flexGrow={1} overflow="hidden" width={contentWidth}>
          <Box flexDirection="column" flexGrow={1} overflow="hidden">
            {/* Let screen content contract so the dashboard palette stays pinned after it. */}
            <Box flexDirection="column" flexGrow={1} flexShrink={1}>
              <Outlet />
            </Box>
            {showPalette && onDashboard && (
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
          {showPalette && !onDashboard && (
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
            clickable={!screenOwnsKeys}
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
      {!screenOwnsKeys && (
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
