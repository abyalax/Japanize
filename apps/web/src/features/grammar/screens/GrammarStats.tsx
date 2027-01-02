import { weakestPatternsFirst } from '@japanize/core';
import type { WebStringKey } from '@japanize/i18n';
import type { GrammarMistakeKind } from '@japanize/shared';
import { ListRow, SectionHeading } from '@/components/Card';
import { QueryView } from '@/components/QueryView';
import { EmptyState } from '@/components/States';
import { useQuery } from '@/data/context';
import type { Repositories } from '@/data/types';
import { useT, useWebUi } from '@/lib/i18n';
import { useOpenRoute } from '@/lib/navigation';

const RECENT = 5;

const KIND_KEY = {
  order: 'wrongOrder',
  pattern: 'patternNotUsed',
  vocabulary: 'differentWords',
  typo: 'spelling',
  skipped: 'skippedLabel',
} as const satisfies Record<GrammarMistakeKind, WebStringKey>;

async function loadGrammarStats({ grammar }: Repositories) {
  const [patterns, stats, recent] = await Promise.all([
    grammar.getPatterns(),
    grammar.getPatternStats(),
    grammar.getMistakes({ limit: RECENT }),
  ]);
  const byId = new Map(patterns.map((pattern) => [pattern.id, pattern]));
  // statistik milik pola yang sudah dihapus dari data tidak ditampilkan
  const rows = weakestPatternsFirst(stats).flatMap((stat) => {
    const pattern = byId.get(stat.patternId);
    return pattern && stat.seen > 0 ? [{ pattern, accuracy: Math.round((stat.correct / stat.seen) * 100) }] : [];
  });
  return { rows, recent };
}

export function GrammarStats() {
  const t = useT();
  const ui = useWebUi();
  const query = useQuery(loadGrammarStats);
  const open = useOpenRoute();

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <QueryView query={query} errorMessage={t('grammarStatsErr')}>
        {({ rows, recent }) =>
          rows.length === 0 ? (
            <EmptyState message={t('noGrammarYet')} actionLabel={t('startBuilding')} onAction={() => open('build')} />
          ) : (
            <>
              <ul className="space-y-2">
                {rows.map(({ pattern, accuracy }) => (
                  <li key={pattern.id}>
                    <ListRow title={pattern.formula} subtitle={pattern.title} trailing={`${accuracy}%`} />
                  </li>
                ))}
              </ul>
              {recent.length > 0 && (
                <>
                  <SectionHeading title={ui.recentMistakes} />
                  <ul className="space-y-2">
                    {recent.map((mistake) => (
                      <li key={mistake.id}>
                        <ListRow
                          title={mistake.expectedText}
                          subtitle={
                            mistake.givenText ? `${t(KIND_KEY[mistake.kind])}: ${mistake.givenText}` : t(KIND_KEY[mistake.kind])
                          }
                        />
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )
        }
      </QueryView>
    </div>
  );
}
