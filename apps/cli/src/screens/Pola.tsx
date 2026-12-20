import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { AnchoredPrompt } from '../components/AnchoredPrompt.js';
import type { GrammarParams } from '../lib/grammar.js';
import { buildPolaSession, judgePola, loadPolaBank, type PolaExercise, type PolaGrade, type PolaSession } from '../lib/pola.js';
import { PALETTE } from '../lib/theme.js';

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
  const [built] = useState(() => build(dataDir, params));
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState<PolaGrade | null>(null);
  const [results, setResults] = useState<PolaGrade[]>([]);

  const exercises = built.session?.exercises ?? [];
  const finished = built.session !== undefined && index >= exercises.length;

  const completed = useRef(false);
  useEffect(() => {
    if (!finished || completed.current || results.length === 0) return;
    completed.current = true;
    onComplete?.(exercises, results);
  }, [finished, results, exercises, onComplete]);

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
            <Text dimColor>Varian yang dilewati (data belum lengkap):</Text>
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
  const progressLabel = `${index + 1}/${exercises.length}`;

  return (
    <Box flexDirection="column" paddingX={1} flexGrow={1}>
      <Text bold color={PALETTE.accent}>
        Pola kalimat <Text dimColor>{progressLabel}</Text>
      </Text>

      <Box marginTop={1} flexDirection="column">
        <Text color={PALETTE.accent}>{current.label}</Text>
        <Text>
          Susun kalimat Jepang dari: <Text bold>{current.prompt}</Text>
        </Text>
      </Box>

      {feedback ? (
        <>
          <Box marginTop={1}>
            <Text>
              Jawabanmu: <Text bold>{feedback.given || '(kosong)'}</Text>
            </Text>
          </Box>
          <Text color={feedback.verdict === 'correct' ? PALETTE.accent : PALETTE.warn}>{feedback.message}</Text>
          <Text dimColor>Enter untuk lanjut.</Text>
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
                : { verdict: 'skipped', given: '', expected: current.sentence.sentence, message: 'Dilewati.' };
              setFeedback(grade);
              setResults((prev) => [...prev, grade]);
              setValue('');
            }}
            trailingLines={2}
          />
          <Box marginTop={1}>
            <Text dimColor>Enter kirim (kosong = lewati) · Esc keluar</Text>
          </Box>
        </>
      )}
    </Box>
  );
}
