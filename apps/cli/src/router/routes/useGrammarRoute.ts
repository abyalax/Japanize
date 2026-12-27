import { useRouteParams } from '@japanize/router';
import { useMemo } from 'react';
import type { GrammarScreen } from '../../commands/types.js';
import { type GrammarParams, loadGrammar } from '../../shared/lib/grammar.js';
import { useServices } from '../../shell/services.js';

/** Services plus the grammar params of this history entry. */
export function useGrammarRoute(id: GrammarScreen) {
  const services = useServices();
  const route = useRouteParams(id);
  const session = route?.session ?? 0;
  const { sessions } = services;
  const params = useMemo<GrammarParams>(() => {
    const { session: _session, ...rest } = route ?? { session: 0 };
    return { ...rest, useCookedMode: sessions.usesCookedMode(session) };
  }, [route, session, sessions]);
  const patterns = () => loadGrammar(services.app.db, services.app.dataDir);
  return { ...services, params, session, patterns };
}
