import type { GrammarSessionSummary } from '@japanize/grammar';
import { WEB_TEXT } from '@japanize/i18n';
import type { GrammarPattern } from '@japanize/shared';
import { Button } from '@/components/Button';
import { Card, SoftTile } from '@/components/Card';
import { EmptyState } from '@/components/States';
import { useMessages, useT, useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';

export interface SessionSummaryProps {
  total: number;
  correct: number;
  skipped: number;
  /** judul pola yang perlu diulang */
  weak?: readonly string[];
  saveFailed?: boolean;
  onAgain: () => void;
}

export function SessionSummary({ total, correct, skipped, weak = [], saveFailed, onAgain }: SessionSummaryProps) {
  const t = useT();
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const navigator = useNavigator();
  return (
    <Card className="space-y-6 p-6 text-center">
      <h2 className="text-2xl font-bold text-primary">{text.sessionComplete}</h2>
      <div className="grid grid-cols-3 gap-3">
        <SoftTile label={ui.correct} value={`${correct} / ${total}`} />
        <SoftTile label={ui.accuracy} value={`${total ? Math.round((correct / total) * 100) : 0}%`} />
        <SoftTile label={ui.skipped} value={skipped} />
      </div>
      {weak.length > 0 && (
        <div className="space-y-2 text-left">
          <h3 className="text-sm font-semibold text-primary">{text.patternsToReview}</h3>
          <ul className="space-y-2">
            {weak.map((title) => (
              <li key={title} className="surface-soft rounded-xl p-3 font-jp text-sm">
                {title}
              </li>
            ))}
          </ul>
        </div>
      )}
      {saveFailed && (
        <p role="alert" className="text-xs text-error">
          {t('someAnswersNotSaved')}
        </p>
      )}
      <div className="space-y-3">
        <Button onClick={onAgain}>{text.practiceAgain}</Button>
        <Button variant="secondary" onClick={() => navigator.go('grammar')}>
          {t('backToGrammar')}
        </Button>
      </div>
    </Card>
  );
}

export interface PatternSessionEndProps {
  patterns: readonly GrammarPattern[];
  summary: GrammarSessionSummary;
  /** jumlah soal yang tersedia; 0 berarti pilihan tidak punya kalimat */
  available: number;
  saveFailed: boolean;
  onAgain: () => void;
}

/** Layar penutup latihan per pola (susun dan terjemahan). */
export function PatternSessionEnd({ patterns, summary, available, saveFailed, onAgain }: PatternSessionEndProps) {
  const t = useT();
  const navigator = useNavigator();
  if (available === 0) {
    return <EmptyState message={t('noSentencesPattern')} actionLabel={t('backLabel')} onAction={() => navigator.go('grammar')} />;
  }
  const { total, correct, skipped, weakPatternIds } = summary;
  const weak = patterns.filter((p) => weakPatternIds.includes(p.id)).map((p) => p.formula);
  return (
    <SessionSummary total={total} correct={correct} skipped={skipped} weak={weak} saveFailed={saveFailed} onAgain={onAgain} />
  );
}
