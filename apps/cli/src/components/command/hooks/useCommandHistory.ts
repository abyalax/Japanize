import { useCallback, useState } from 'react';
import type { CliCtx } from '../../../commands';
import { addHistory, loadHistory } from '../../../shared/lib/commandHistory';

interface UseCommandHistoryOptions {
  ctx: CliCtx;
  inQuiz: boolean;
}

export function useCommandHistory({ ctx, inQuiz }: UseCommandHistoryOptions) {
  const [history, setHistory] = useState(() => (ctx.app.db ? loadHistory(ctx.app.db) : []));

  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [historyDraft, setHistoryDraft] = useState('');

  const reset = useCallback(() => {
    setHistoryIndex(null);
  }, []);

  const navigate = useCallback(
    (direction: 'up' | 'down', value: string, setValue: (value: string) => void): boolean => {
      if (inQuiz || history.length === 0) return false;

      if (historyIndex === null) {
        if (direction === 'down') return false;

        setHistoryDraft(value);

        const index = history.length - 1;
        setHistoryIndex(index);
        setValue(history[index] ?? '');

        return true;
      }

      if (direction === 'up') {
        const index = Math.max(0, historyIndex - 1);

        setHistoryIndex(index);
        setValue(history[index] ?? '');

        return true;
      }

      if (historyIndex < history.length - 1) {
        const index = historyIndex + 1;

        setHistoryIndex(index);
        setValue(history[index] ?? '');
      } else {
        setHistoryIndex(null);
        setValue(historyDraft);
      }

      return true;
    },
    [history, historyIndex, historyDraft, inQuiz],
  );

  const save = useCallback(
    (line: string) => {
      if (inQuiz || !ctx.app.db) return;

      setHistory(addHistory(ctx.app.db, line));
    },
    [ctx.app.db, inQuiz],
  );

  return {
    history,
    historyIndex,
    reset,
    navigate,
    save,
  };
}
