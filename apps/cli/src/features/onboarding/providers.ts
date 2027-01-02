/**
 * TrackProvider untuk tiga track onboarding (P6.3.1). Satu-satunya tempat yang tahu cara unit
 * `lesson:N` / `grammar:N` / `sentences:N` diterjemahkan menjadi perintah palette.
 */
import { type LaunchOptions, type LaunchSpec, type TrackProvider, type UnitRef, UnknownUnitError } from '@japanize/onboarding';
import type { ContentSource } from './content.js';

const withCount = (questions?: number): string => (questions && questions > 0 ? ` ${questions}` : '');

const LESSON_MODES = ['type', 'choice', 'flash'] as const;
const GRAMMAR_MODES = ['build', 'translate-id-ja', 'translate-ja-id'] as const;

function lessonLaunch(ref: UnitRef, opts?: LaunchOptions): LaunchSpec {
  const mode = opts?.mode && (LESSON_MODES as readonly string[]).includes(opts.mode) ? opts.mode : 'type';
  const count = opts?.questions && opts.questions > 0 ? ` -n ${opts.questions}` : '';
  return {
    command: `/quiz ${ref.number} -m ${mode}${count}`,
    mode,
    modes: [...LESSON_MODES],
    // Pilihan ganda paling ringan; tidak ada mode yang lebih ringan bila sudah memakainya.
    ...(mode === 'choice' ? {} : { easierMode: 'choice' }),
  };
}

function grammarLaunch(patternId: string, opts?: LaunchOptions): LaunchSpec {
  const mode = opts?.mode && (GRAMMAR_MODES as readonly string[]).includes(opts.mode) ? opts.mode : 'build';
  const count = withCount(opts?.questions);
  const command =
    mode === 'translate-id-ja'
      ? `/translate id-ja ${patternId}${count}`
      : mode === 'translate-ja-id'
        ? `/translate ja-id ${patternId}${count}`
        : `/build ${patternId}${count}`;
  // Susun potongan lebih ringan daripada menerjemahkan; selain itu tidak ada tingkat yang lebih mudah.
  return { command, mode, modes: [...GRAMMAR_MODES], ...(mode === 'build' ? {} : { easierMode: 'build' }) };
}

function sentencesLaunch(ref: UnitRef, opts?: LaunchOptions): LaunchSpec {
  const count = opts?.questions && opts.questions > 0 ? ` -n ${opts.questions}` : '';
  return { command: `/kalimat -l ${ref.number}${count}`, mode: 'type' };
}

export function createProviders(source: ContentSource): TrackProvider[] {
  return [
    {
      id: 'lesson',
      label: 'Lesson',
      listUnits: () => source.lessons(),
      launch: lessonLaunch,
      listening: (ref) => (source.listeningLessons().has(ref.number) ? { command: `/listening ${ref.number}` } : null),
    },
    {
      id: 'grammar',
      label: 'Grammar',
      listUnits: () => source.grammar().units,
      launch: (ref, opts) => {
        const patternId = source.grammar().patternIds[ref.number - 1];
        if (!patternId) throw new UnknownUnitError(`Grammar ${ref.number} tidak ada`);
        return grammarLaunch(patternId, opts);
      },
    },
    {
      id: 'sentences',
      label: 'Sentences',
      listUnits: () => source.sentences(),
      launch: sentencesLaunch,
    },
  ];
}
