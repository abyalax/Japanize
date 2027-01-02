import { useT, useWebUi } from '@/lib/i18n';
import { Button } from './Button';
import { Card } from './Card';

export function EmptyState({ message, actionLabel, onAction }: { message: string; actionLabel: string; onAction: () => void }) {
  return (
    <Card className="text-center">
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button onClick={onAction}>{actionLabel}</Button>
    </Card>
  );
}

/** Blok seukuran ListRow. */
export function LoadingRows({ count = 3 }: { count?: number }) {
  const ui = useWebUi();
  return (
    <output aria-label={ui.loading} className="block space-y-2">
      {Array.from({ length: count }).map((_, row) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows are identical and never reordered
        <div key={`loading-row-${row}`} className="surface-soft h-[74px] rounded-xl" />
      ))}
    </output>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useT();
  return (
    <Card className="border-error-border bg-error-bg text-center">
      <p role="alert" className="text-sm text-error">
        {message}
      </p>
      <Button variant="secondary" onClick={onRetry}>
        {t('tryAgain')}
      </Button>
    </Card>
  );
}
