import type { WebStringKey } from '@japanize/i18n';
import type { RouteId } from '@japanize/router';
import { ListRow, SectionHeading } from '@/components/Card';
import { useT, useWebUi } from '@/lib/i18n';
import { useOpenRoute } from '@/lib/navigation';

const EXERCISES: readonly { id: RouteId; title: WebStringKey; description: WebStringKey }[] = [
  { id: 'patterns', title: 'hubPatterns', description: 'hubPatternsDesc' },
  { id: 'build', title: 'hubBuild', description: 'hubBuildDesc' },
  { id: 'translate', title: 'hubTranslate', description: 'hubTranslateDesc' },
  { id: 'pola', title: 'hubPola', description: 'hubPolaDesc' },
  { id: 'gstats', title: 'hubGstats', description: 'hubGstatsDesc' },
];

export function GrammarHub() {
  const t = useT();
  const ui = useWebUi();
  const open = useOpenRoute();
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <SectionHeading title={ui.grammarPractice} subtitle={ui.chooseExercise} />
      <ul className="space-y-2">
        {EXERCISES.map((item) => (
          <li key={item.id}>
            <ListRow title={t(item.title)} subtitle={t(item.description)} trailing="›" onClick={() => open(item.id)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
