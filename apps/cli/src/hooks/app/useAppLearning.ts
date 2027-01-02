import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createLearn } from '../../features/onboarding/engine';
import { LearnHost } from '../../features/onboarding/host';
import type { AppContext } from '../../shared/lib/db';

export function useAppLearning(app: AppContext) {
  const dataDirRef = useRef<string | null>(app.dataDir);

  const learnHost = useMemo(() => {
    const { engine, source } = createLearn({
      db: app.db,
      dataDir: () => dataDirRef.current,
      appRoot: app.appRoot,
    });

    return new LearnHost(engine, source);
  }, [app.db, app.appRoot]);

  useSyncExternalStore(learnHost.subscribe, learnHost.getVersion);

  const [initialScreen] = useState<'learn' | 'dashboard'>(() =>
    process.env.JAPANIZE_WELCOME !== 'off' && learnHost.engine.state().name === 'welcome' ? 'learn' : 'dashboard',
  );

  return { learnHost, dataDirRef, initialScreen };
}
