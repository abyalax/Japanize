import { useStdout, useWindowSize } from 'ink';
import { useEffect, useState } from 'react';

export interface TerminalSize {
  columns: number;
  rows: number;
}

/**
 * Ink re-runs Yoga layout and repaints on the stdout 'resize' event, but it never re-renders React, and
 * useStdout() does not subscribe to resize. Everything derived from stdout.columns/rows during render
 * (root height, sidebar width, status bar width) therefore stayed at the old size until some unrelated
 * state change, leaving a frame wider/taller than the terminal. Subscribing here re-renders the tree.
 */
export function useTerminalSize(): TerminalSize {
  const { columns, rows } = useWindowSize();
  const { stdout } = useStdout();
  const [size, setSize] = useState<TerminalSize>(() => ({ columns: columns ?? 80, rows: rows ?? 24 }));

  useEffect(() => {
    const sync = () => {
      const next = { columns: columns ?? 80, rows: rows ?? 24 };
      setSize((prev) => (prev.columns === next.columns && prev.rows === next.rows ? prev : next));
    };
    stdout.on('resize', sync);
    sync(); // a resize may have happened between the first render and this effect
    return () => {
      stdout.off('resize', sync);
    };
  }, [stdout, columns, rows]);

  return size;
}
