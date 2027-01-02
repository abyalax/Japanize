import { WEB_TEXT } from '@japanize/i18n';
import { useMessages, useT } from '@/lib/i18n';
/** Teks mengikuti artboard `Main`. */
export function Hero() {
  const t = useT();
  const text = useMessages(WEB_TEXT);
  return (
    <div className="mx-auto max-w-xl space-y-3 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--accent)]">{text.calmPractice}</p>
      <h1 aria-label="Japanize" className="text-3xl font-bold tracking-tight text-primary">
        <span className="font-jp font-semibold" lang="ja">
          和習
        </span>{' '}
        Japanize
      </h1>
      <p className="text-sm leading-relaxed text-muted-foreground">{t('heroBlurb')}</p>
    </div>
  );
}
