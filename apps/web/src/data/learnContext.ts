import { createContext, useContext, useEffect } from 'react';
import type { LearnHost } from './learn';

export const LearnContext = createContext<LearnHost | null>(null);

export function useLearnHost(): LearnHost {
  const host = useContext(LearnContext);
  if (!host) throw new Error('useLearnHost harus dipakai di dalam LearnContext');
  return host;
}

/** Laporkan hasil begitu semua soal terjawab. */
export function useLearnReport(answered: number, correct: number, total: number): void {
  const host = useLearnHost();
  useEffect(() => {
    if (total > 0 && answered >= total) host.report(answered, correct);
  }, [host, answered, correct, total]);
}
