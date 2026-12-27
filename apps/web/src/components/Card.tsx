import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('surface-card space-y-4 rounded-2xl p-5', className)} {...props} />;
}

export function SoftTile({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="surface-soft rounded-xl p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-primary">{value}</p>
    </div>
  );
}

export function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h2 className="text-lg font-bold text-primary">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

export function ListRow({ title, subtitle, trailing }: { title: string; subtitle?: string; trailing?: ReactNode }) {
  return (
    <div className="surface-card flex items-center justify-between gap-3 rounded-xl p-4">
      <div className="min-w-0 break-words">
        <p className="font-jp font-semibold text-primary">{title}</p>
        {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {trailing && <span className="shrink-0 text-xs font-semibold text-muted-foreground">{trailing}</span>}
    </div>
  );
}
