import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { LoadRepositories } from './repositories';
import type { Repositories } from './types';

export const DataContext = createContext<LoadRepositories | null>(null);

export function useRepositories(): LoadRepositories {
  const load = useContext(DataContext);
  if (!load) throw new Error('useRepositories harus dipakai di dalam DataContext');
  return load;
}

export type QueryState<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

/** `query` harus stabil antar render (definisikan di luar komponen). */
export function useQuery<T>(query: (repositories: Repositories) => Promise<T>): QueryState<T> & { retry: () => void } {
  const load = useRepositories();
  const [state, setState] = useState<QueryState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt memicu ulang query
  useEffect(() => {
    let active = true;
    // ambil ulang setelah data berubah: daftar lama tetap tampil, posisi gulir tidak hilang
    setState((previous) => (previous.status === 'ready' ? previous : { status: 'loading' }));
    load()
      .then(query)
      .then(
        (data) => active && setState({ status: 'ready', data }),
        (error: unknown) => {
          console.error(error);
          if (active) setState({ status: 'error' });
        },
      );
    return () => {
      active = false;
    };
  }, [load, query, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { ...state, retry };
}
