import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { AppContext } from '../../lib/db';
import { createLearn } from '../../onboarding/engine';
import { LearnHost } from '../../onboarding/host';

export function useAppLearning(app: AppContext) {
  const dataDirRef = useRef<string | null>(app.dataDir);

  const learnHost = useMemo(() => {
    const { engine, source } = createLearn({
      db: app.db,
      dataDir: () => dataDirRef.current,
    });

    return new LearnHost(engine, source);
  }, [app.db]);

  useSyncExternalStore(learnHost.subscribe, learnHost.getVersion);

  const [initialScreen] = useState<'learn' | 'dashboard'>(() =>
    process.env.JAPANIZE_WELCOME !== 'off' && learnHost.engine.state().name === 'welcome' ? 'learn' : 'dashboard',
  );

  return { learnHost, dataDirRef, initialScreen };
}
