import { useRouteParams } from '@japanize/router';
import { Words } from '../../components/words/Words.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import type { CliRoute } from '../types.js';

function WordsRoute() {
  const { app, cardsVersion, paletteOpen, sidebarActive, contentWidth, setInputFocused } = useServices();
  const params = useRouteParams('words');
  const { cards } = useServices();
  const lessonCards = cards.filter((card) => card.lesson === params?.lesson).length;
  useScreenSummary([params?.lesson ? `Pelajaran ${params.lesson} · ${lessonCards} kata` : 'Ringkasan semua pelajaran']);
  return (
    <Words
      db={app.db}
      lesson={params?.lesson ?? null}
      version={cardsVersion}
      active={!paletteOpen && !sidebarActive}
      contentWidth={contentWidth}
      setInputFocused={setInputFocused}
    />
  );
}

export const wordsRoute: CliRoute = {
  meta: { keys: 'shell', header: 'compact', ownsCtrlF: true, ownsArrows: true, selfPaged: true },
  Component: WordsRoute,
};
