import { type DB, getListeningProgress, recordListeningPlay } from '@japanize/database';
import { useListening } from '@japanize/hooks';
import { fill } from '@japanize/i18n';
import { filterTracks, summarize, type Track } from '@japanize/listening';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { loadLibrary } from '../../../shared/lib/listeningLibrary.js';
import { ListeningPlayer } from '../../../shared/lib/listeningPlayer.js';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useViewport } from '../../../shell/ScrollViewport.js';
import { useCliText } from '../../../shell/useCliText.js';
import { ListeningQuiz } from './ListeningQuiz.js';

/** Baris viewport di luar daftar: judul, status, petunjuk, margin. */
const CHROME_ROWS = 7;
const REPEAT_LABEL = { off: 'mati', one: 'satu', all: 'semua' } as const;
const VIEWS = ['list', 'transcript', 'reading'] as const;

export interface ListeningProps {
  db: DB;
  dataDir: string | null;
  appRoot: string;
  lesson?: number;
  active: boolean;
}

const label = (t: Track) =>
  `${String(t.number).padStart(3, '0')}  ${t.lesson ? `L${t.lesson}`.padEnd(4) : '    '} ${t.title?.id ?? t.id}`;

export function Listening({ db, dataDir, appRoot, lesson: initialLesson, active }: ListeningProps): React.JSX.Element {
  const ui = useCliText();
  const { height } = useViewport();
  const library = useMemo(() => loadLibrary(dataDir, appRoot), [dataDir, appRoot]);
  const lessons = useMemo(
    () => [...new Set(library.tracks.flatMap((t) => (t.lesson ? [t.lesson] : [])))].sort((a, b) => a - b),
    [library],
  );
  const [lesson, setLesson] = useState(initialLesson);
  const tracks = useMemo(() => filterTracks(library.tracks, { lesson }), [library, lesson]);
  const player = useMemo(() => new ListeningPlayer({ dir: library.dir ?? '' }), [library]);
  const [progress, setProgress] = useState(() => getListeningProgress(db));
  const { current, repeat, error, play, next, prev, stop, cycleRepeat } = useListening(tracks, player, (id) => {
    recordListeningPlay(db, id);
    setProgress(getListeningProgress(db));
  });
  const [cursor, setCursor] = useState(0);
  const [view, setView] = useState<(typeof VIEWS)[number]>('list');
  const [offset, setOffset] = useState(0);
  // pinned so auto-advance does not swap the questions being answered
  const [quiz, setQuiz] = useState<Track | null>(null);

  useEffect(() => {
    const index = tracks.findIndex((t) => t.id === current?.id);
    if (index >= 0) setCursor(index);
  }, [current, tracks]);

  const pageSize = Math.max(3, height - CHROME_ROWS);
  const selected = tracks[Math.min(cursor, tracks.length - 1)];
  const shown = current ?? selected;
  const text = view === 'reading' ? shown?.reading : shown?.transcript;
  const lines = (text ?? ui.listenNoTranscript).split('\n');
  const top = Math.min(offset, Math.max(0, lines.length - pageSize));

  const turnLesson = (delta: 1 | -1) => {
    setQuiz(null);
    const choices = [undefined, ...lessons];
    setLesson(choices[(choices.indexOf(lesson) + delta + choices.length) % choices.length]);
    setCursor(0);
  };
  const move = (delta: 1 | -1) => {
    if (view === 'list') setCursor(Math.min(Math.max(cursor + delta, 0), Math.max(0, tracks.length - 1)));
    else setOffset(Math.max(0, top + delta));
  };

  useInput(
    (input, key) => {
      if (key.meta || key.ctrl) return;
      if (key.upArrow) move(-1);
      else if (key.downArrow) move(1);
      else if (key.leftArrow) turnLesson(-1);
      else if (key.rightArrow) turnLesson(1);
      else if (key.return) {
        if (selected) play(selected.id);
      } else if (input === 'n') next();
      else if (input === 'p') prev();
      else if (input === 's') stop();
      else if (input === 'r') cycleRepeat();
      else if (input === 'k') setQuiz(quiz ? null : (shown ?? null));
      else if (input === 't') {
        setQuiz(null);
        setView(VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length]);
        setOffset(0);
      }
    },
    { isActive: active },
  );

  if (library.error || library.tracks.length === 0) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Text color={PALETTE.warn}>{library.error ?? `Tidak ada file audio di ${library.dir}`}</Text>
        <Text dimColor>{fill(ui.listeningEnv, { file: 'minna_shokyu_1_001.mp3' })}</Text>
      </Box>
    );
  }

  const { heard, total } = summarize(tracks, progress);
  const start = Math.max(0, Math.min(cursor - Math.floor(pageSize / 2), tracks.length - pageSize));

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        Listening · {lesson ? `${ui.listenLessonPrefix}${lesson}` : ui.listenAllLessons} · {ui.listenHeard} {heard}/{total}
      </Text>
      <Text color={error ? PALETTE.err : undefined} wrap="truncate-end">
        {error ?? (current ? `▶ ${label(current)}` : '■ berhenti')} · ulang: {REPEAT_LABEL[repeat]}
      </Text>
      <Box flexDirection="column" marginTop={1}>
        {quiz ? (
          <ListeningQuiz key={quiz.id} track={quiz} active={active} />
        ) : view === 'list' ? (
          tracks.slice(start, start + pageSize).map((t) => (
            <Text
              key={t.id}
              wrap="truncate-end"
              color={t.id === selected?.id ? PALETTE.accent : undefined}
              bold={t.id === selected?.id}
            >
              {t.id === selected?.id ? '›' : ' '} {label(t)} {progress[t.id] ? `✓${progress[t.id].plays}` : ''}
            </Text>
          ))
        ) : (
          lines.slice(top, top + pageSize).map((line, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: baris transkrip bisa berulang dan tidak diurutkan ulang
            <Text key={`${top + i}`} wrap="truncate-end">
              {line}
            </Text>
          ))
        )}
      </Box>
      <Box marginTop={1}>
        <Text dimColor wrap="truncate-end">
          Enter putar · s stop · n/p pindah · r ulang · t transkrip/kana · k soal · ←→ pelajaran · Esc keluar
        </Text>
      </Box>
    </Box>
  );
}
