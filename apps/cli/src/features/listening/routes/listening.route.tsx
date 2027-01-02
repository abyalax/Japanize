import { useRouteParams } from '@japanize/router';
import type { CliRoute } from '../../../router/types.js';
import { useServices } from '../../../shell/services.js';
import { useScreenSummary } from '../../../shell/transcript.js';
import { Listening } from '../screens/Listening.js';

function ListeningRoute() {
  const { app, paletteOpen, sidebarActive } = useServices();
  const lesson = useRouteParams('listening')?.lesson;
  useScreenSummary([lesson ? `Listening · Pelajaran ${lesson}` : 'Listening']);
  return (
    <Listening
      key={lesson ?? 0}
      db={app.db}
      dataDir={app.dataDir}
      appRoot={app.appRoot}
      lesson={lesson}
      active={!paletteOpen && !sidebarActive}
    />
  );
}

export const listeningRoute: CliRoute = {
  meta: { keys: 'shell', header: 'compact', ownsArrows: true, selfPaged: true },
  Component: ListeningRoute,
};
