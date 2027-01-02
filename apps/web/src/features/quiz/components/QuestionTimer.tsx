import { useEffect, useState } from 'react';
import { useWebUi } from '@/lib/i18n';

const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Lama mengerjakan soal ini. Beri `key` per soal supaya mulai dari nol. */
export function QuestionTimer({ running }: { running: boolean }) {
  const ui = useWebUi();
  const [seconds, setSeconds] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: seconds hanya dibaca saat mulai
  useEffect(() => {
    if (!running) return;
    const start = Date.now() - seconds * 1000;
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 250);
    return () => clearInterval(id);
  }, [running]);

  return (
    <span role="timer" aria-label={ui.timeOnQuestion} className="text-xs font-medium tabular-nums text-muted-foreground">
      {format(seconds)}
    </span>
  );
}
