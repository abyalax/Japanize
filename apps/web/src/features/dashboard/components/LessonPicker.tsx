import { CategoryCard } from '@/components/Practice';
import { useWebUi } from '@/lib/i18n';
import type { LessonOption } from '../hooks/useDashboard';
import { SectionLabel } from './SectionLabel';

export interface LessonPickerProps {
  lessons: readonly LessonOption[];
  selected: number | undefined;
  /** undefined = semua pelajaran */
  onSelect: (lesson: number | undefined) => void;
}

/** Kartu kategori desain, diisi pelajaran dari data (ui-plan bagian 12). */
export function LessonPicker({ lessons, selected, onSelect }: LessonPickerProps) {
  const ui = useWebUi();
  const total = lessons.reduce((sum, lesson) => sum + lesson.wordCount, 0);
  return (
    <div className="space-y-3">
      <SectionLabel title={ui.chooseLesson} note={ui.selectToBegin} />
      {/* tinggi setara empat kartu di desain; sisanya digulir */}
      <div className="max-h-[22rem] space-y-3.5 overflow-y-auto p-0.5">
        <CategoryCard
          glyph="全"
          title={ui.allLessons}
          description={`${total} words from every lesson`}
          selected={selected === undefined}
          onClick={() => onSelect(undefined)}
        />
        {lessons.map((lesson) => (
          <CategoryCard
            key={lesson.number}
            glyph={String(lesson.number)}
            title={`Lesson ${lesson.number}`}
            description={`${lesson.wordCount} words, such as ${lesson.preview}`}
            selected={selected === lesson.number}
            onClick={() => onSelect(lesson.number)}
          />
        ))}
      </div>
    </div>
  );
}
