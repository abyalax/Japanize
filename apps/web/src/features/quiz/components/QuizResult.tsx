import { kana, type Result, resultOk } from '@japanize/core';
import type { QuizSessionSummary } from '@japanize/shared';
import { Button } from '@/components/Button';
import { Card, SoftTile } from '@/components/Card';

export interface QuizResultProps {
  summary: QuizSessionSummary;
  results: readonly Result[];
  showRomaji: boolean;
  saveFailed: boolean;
  onAgain: () => void;
  onRetryMissed: () => void;
  onHome: () => void;
}

function MissedRow({ result, showRomaji }: { result: Result; showRomaji: boolean }) {
  const [card] = result.question.cards;
  if (!card) return null;
  const romaji = showRomaji ? kana.toRomaji(card.ja) : null;
  return (
    <li className="surface-soft flex items-center gap-3.5 rounded-xl p-3.5">
      <span className="max-w-[45%] shrink-0 break-words font-jp text-xl font-semibold text-primary" lang="ja">
        {card.ja}
      </span>
      <div className="min-w-0 break-words">
        <p className="text-sm font-medium">{card.idn}</p>
        <p className="text-xs text-muted-foreground">
          {romaji && `${romaji} · `}
          {result.given ? `Your answer: ${result.given}` : result.verdict === 'skipped' ? 'Skipped' : 'Not remembered'}
        </p>
      </div>
    </li>
  );
}

/** Ringkasan sesi, mengikuti artboard `Hasil`. */
export function QuizResult({ summary, results, showRomaji, saveFailed, onAgain, onRetryMissed, onHome }: QuizResultProps) {
  const missed = results.filter((result) => !resultOk(result));
  return (
    <Card className="space-y-6 p-6 text-center">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--accent)]">Session Complete</p>
        <h2 className="text-2xl font-bold text-primary">Well practiced.</h2>
        <p className="text-sm text-muted-foreground">Here is your summary for this study session.</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <SoftTile label="Score" value={`${summary.points} / ${summary.total}`} />
        <SoftTile label="Accuracy" value={`${Math.round(summary.accuracy)}%`} />
        <SoftTile label="Best Streak" value={summary.bestStreak} />
      </div>

      {missed.length > 0 && (
        <div className="space-y-3 pt-2 text-left">
          <h3 className="text-sm font-semibold text-primary">Items to Review</h3>
          <ul className="space-y-2.5">
            {missed.map((result) => (
              <MissedRow key={result.question.prompt} result={result} showRomaji={showRomaji} />
            ))}
          </ul>
        </div>
      )}

      {saveFailed && (
        <p role="alert" className="text-xs text-error">
          This session could not be saved.
        </p>
      )}

      <div className="space-y-3 pt-2">
        <Button onClick={onAgain}>Practice Again</Button>
        {missed.length > 0 && (
          <Button variant="secondary" onClick={onRetryMissed}>
            Retry Missed
          </Button>
        )}
        <Button variant="secondary" onClick={onHome}>
          Return Home
        </Button>
      </div>
    </Card>
  );
}
