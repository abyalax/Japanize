import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useState } from 'react';
import { AnchoredPrompt } from '../../../components/ui/AnchoredPrompt';
import { useFireOnce } from '../../../hooks/useFireOnce';
import type { GrammarParams } from '../../../shared/lib/grammar';
import {
  buildPolaSession,
  judgePola,
  loadPolaBank,
  type PolaExercise,
  type PolaGrade,
  type PolaSession,
} from '../../../shared/lib/pola';
import { PALETTE } from '../../../shared/lib/theme';
import { useCliText } from '../../../shell/useCliText.js';
import { AnswerEcho, ExerciseHeader } from '../components/GrammarSessionParts';

export interface PolaProps {
  /** folder data (AppContext.dataDir) berisi kosakata.csv dan lesson.json */
  dataDir: string | null;
  params: GrammarParams;
  /** true selama kolom ketik aktif, supaya "/" "?" tidak membuka PALETTE */
  setCapture: (capturing: boolean) => void;
  /** dipanggil sekali saat semua soal selesai (dipakai onboarding) */
  onComplete?: (exercises: readonly PolaExercise[], grades: readonly PolaGrade[]) => void;
}

interface Built {
  session?: PolaSession;
  error?: string;
}

/** Bangun sesi sekali saat layar dibuka; galat dikembalikan sebagai pesan, bukan dilempar. */
function build(dataDir: string | null, params: GrammarParams): Built {
  try {
    const polaId = params.patternId === undefined ? undefined : Number(params.patternId);
    return { session: buildPolaSession(loadPolaBank(dataDir), { polaId, count: params.count, lesson: params.lesson }) };
  } catch (err) {
    return { error: (err as Error).message };
  }
}

/**
 * Latihan pola kalimat (/kalimat): tampilkan arti tiap kosakata dalam pola, lalu ketik kalimat Jepangnya.
 * Enter kosong = lewati. Setelah umpan balik, Enter untuk lanjut.
 */
export function Pola({ dataDir, params, setCapture, onComplete }: PolaProps): React.JSX.Element {
  const ui = useCliText();
  const [built] = useState(() => build(dataDir, params));
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState<PolaGrade | null>(null);
  const [results, setResults] = useState<PolaGrade[]>([]);

  const exercises = built.session?.exercises ?? [];
  const finished = built.session !== undefined && index >= exercises.length;

  useFireOnce(finished && results.length > 0, () => onComplete?.(exercises, results));

  useEffect(() => {
    setCapture(!finished && exercises.length > 0);
    return () => setCapture(false);
  }, [finished, exercises.length, setCapture]);

  useInput((input, key) => {
    if (feedback && (key.return || input === ' ')) {
      setFeedback(null);
      setIndex((i) => i + 1);
    }
  });

  if (built.error) {
    return (
      <Box paddingX={1}>
        <Text color={PALETTE.warn}>{built.error}</Text>
      </Box>
    );
  }

  const session = built.session as PolaSession;

  if (finished) {
    const correct = results.filter((r) => r.verdict === 'correct').length;
    const skippedCount = results.filter((r) => r.verdict === 'skipped').length;
    const accuracy = results.length ? Math.round((correct / results.length) * 100) : 0;
    return (
      <Box flexDirection="column" paddingX={1}>
        <Text bold color={PALETTE.accent}>
          Latihan pola selesai
        </Text>
        <Text>
          Benar {correct}/{results.length} · akurasi {accuracy}% · dilewati {skippedCount}
        </Text>
        {session.skipped.length > 0 && (
          <Box flexDirection="column" marginTop={1}>
            <Text dimColor>{ui.variantsSkipped}</Text>
            {session.skipped.map((s) => (
              <Text key={s} dimColor>
                · {s}
              </Text>
            ))}
          </Box>
        )}
      </Box>
    );
  }

  const current = exercises[index];

  return (
    <Box flexDirection="column" paddingX={1} flexGrow={1}>
      <ExerciseHeader title="Pola kalimat" index={index} total={exercises.length} />

      <Box marginTop={1} flexDirection="column">
        <Text color={PALETTE.accent}>{current.label}</Text>
        <Text>
          Susun kalimat Jepang dari: <Text bold>{current.prompt}</Text>
        </Text>
      </Box>

      {feedback ? (
        <>
          <AnswerEcho given={feedback.given} />
          <Text color={feedback.verdict === 'correct' ? PALETTE.accent : PALETTE.warn}>{feedback.message}</Text>
          <Text dimColor>{ui.pressEnterContinue}</Text>
        </>
      ) : (
        <>
          <Box flexGrow={1} />
          <AnchoredPrompt
            prefix={'\u276F '}
            value={value}
            onChange={setValue}
            onSubmit={(text) => {
              const raw = text.trim();
              const grade: PolaGrade = raw
                ? judgePola(current, raw)
                : { verdict: 'skipped', given: '', expected: current.sentence.sentence, message: ui.skippedMsg };
              setFeedback(grade);
              setResults((prev) => [...prev, grade]);
              setValue('');
            }}
          />
          <Box marginTop={1}>
            <Text dimColor>{ui.enterSendSkip}</Text>
          </Box>
        </>
      )}
    </Box>
  );
}
