import type { ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { ProgressBar } from '@/components/Practice';
import { useWebUi } from '@/lib/i18n';

export interface QuizStatusProps {
  category: string;
  streak: number;
  score: number;
  position: number;
  total: number;
  timer?: ReactNode;
}

/** Badge, streak, skor, dan progres di atas kartu soal. */
export function QuizStatus({ category, streak, score, position, total, timer }: QuizStatusProps) {
  const ui = useWebUi();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 text-xs">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="surface-soft truncate rounded-lg px-2.5 py-1 font-medium text-primary">{category}</span>
          <span className="font-medium text-muted-foreground">N5</span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="surface-soft flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium text-primary">
            <Icon name="sparkle" size={14} />
            <span>
              Streak: <strong>{streak}</strong>
            </span>
          </span>
          <span className="font-medium">
            Score: <strong>{score}</strong>
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <ProgressBar label={ui.quizProgress} value={position} max={total} />
        </div>
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          {position} / {total}
        </span>
        {timer}
      </div>
    </div>
  );
}
