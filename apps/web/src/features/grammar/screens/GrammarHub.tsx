import type { RouteId } from '@japanize/router';
import { ListRow, SectionHeading } from '@/components/Card';
import { useWebUi } from '@/lib/i18n';
import { useOpenRoute } from '@/lib/navigation';

const EXERCISES: readonly { id: RouteId; title: string; description: string }[] = [
  { id: 'patterns', title: 'Patterns', description: 'Browse all patterns' },
  { id: 'build', title: 'Build', description: 'Arrange the pieces' },
  { id: 'translate', title: 'Translate', description: 'Japanese and Indonesian' },
  { id: 'pola', title: 'Pattern drill', description: 'Type full sentences' },
  { id: 'gstats', title: 'Grammar stats', description: 'Accuracy per pattern' },
];

export function GrammarHub() {
  const ui = useWebUi();
  const open = useOpenRoute();
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <SectionHeading title={ui.grammarPractice} subtitle={ui.chooseExercise} />
      <ul className="space-y-2">
        {EXERCISES.map((item) => (
          <li key={item.id}>
            <ListRow title={item.title} subtitle={item.description} trailing="›" onClick={() => open(item.id)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
