import { useRouteParams } from '@japanize/router';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { createCliDashboard, savePeriod } from '../../../dashboard/index.js';
import type { CliRoute } from '../../../router/types.js';
import { useServices } from '../../../shell/services.js';
import { useScreenSummary } from '../../../shell/transcript.js';
import { Stats } from '../screens/Stats.js';

function StatsView() {
  const { app, cards, progress, paletteOpen, sidebarActive, setScreen, handleSubmit, viewport, contentWidth } = useServices();
  const params = useRouteParams('stats');
  const [dashboard] = useState(() =>
    createCliDashboard({
      db: app.db,
      dataDir: app.dataDir,
      appRoot: app.appRoot,
      report: params?.report,
      period: params?.period,
    }),
  );
  useScreenSummary([`${cards.length} kartu · ${progress.stats.dueCount(cards)} jatuh tempo`]);
  return (
    <Stats
      dashboard={dashboard}
      width={contentWidth}
      height={viewport.height}
      active={!paletteOpen && !sidebarActive}
      onHome={() => setScreen('dashboard')}
      onCommand={handleSubmit}
      onPeriod={(period) => savePeriod(app.db, period)}
    />
  );
}

/** Tiap navigasi ke /stats membuat snapshot baru. */
function StatsRoute() {
  return <StatsView key={useLocation().key} />;
}

export const statsRoute: CliRoute = {
  meta: { keys: 'shell', header: 'compact', ownsEscape: true, ownsArrows: true, selfPaged: true },
  Component: StatsRoute,
};
