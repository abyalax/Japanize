import type { ReactNode } from 'react';
import { ErrorState, LoadingRows } from './States';

export type QueryResult<T> = ({ status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T }) & {
  retry: () => void;
};

export interface QueryViewProps<T> {
  query: QueryResult<T>;
  errorMessage: string;
  children: (data: T) => ReactNode;
}

/** Loading dan error seragam untuk layar yang membaca data. */
export function QueryView<T>({ query, errorMessage, children }: QueryViewProps<T>) {
  if (query.status === 'loading') return <LoadingRows />;
  if (query.status === 'error') return <ErrorState message={errorMessage} onRetry={query.retry} />;
  return children(query.data);
}
