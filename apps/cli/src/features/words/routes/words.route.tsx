import { useRouteParams } from '@japanize/router';
import type { CliRoute } from '../../../router/types';
import { useServices } from '../../../shell/services';
import { useScreenSummary } from '../../../shell/transcript';
import { Words } from '../components/Words';

function WordsRoute() {
  const { app, cardsVersion, paletteOpen, sidebarActive, contentWidth, setInputFocused } = useServices();
  const params = useRouteParams('words');
  const { cards } = useServices();
  const lessonCards = cards.filter((card) => card.lesson === params?.lesson).length;
  useScreenSummary([
    params?.lesson === -1
      ? `Semua kata · ${cards.length} kata`
      : params?.lesson
        ? `Pelajaran ${params.lesson} · ${lessonCards} kata`
        : 'Ringkasan semua pelajaran',
  ]);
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
