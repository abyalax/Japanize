import { type kana, kanaQuiz } from '@japanize/core';
import { useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { PillGroup } from '@/components/PillGroup';
import { SessionFrame } from '@/components/SessionFrame';
import { type DrillItem, TypedDrill } from '@/components/TypedDrill';
import { useT, useWebUi } from '@/lib/i18n';
import { useBack } from '@/lib/navigation';

const QUESTIONS = 10;

const SCOPES = ['all', 'hiragana', 'katakana'] as const;
type Scope = (typeof SCOPES)[number];

function pick(scope: Scope): DrillItem[] {
  const script: kana.KanaScript | undefined = scope === 'all' ? undefined : scope;
  return kanaQuiz.pickQuestions(kanaQuiz.quizPool({ script }), QUESTIONS).map((entry) => ({
    prompt: entry.kana,
    answer: entry.romaji,
    check: (typed) => kanaQuiz.isCorrect(entry, typed),
  }));
}

function Round({ scope, onAgain }: { scope: Scope; onAgain: () => void }) {
  const ui = useWebUi();
  const items = useMemo(() => pick(scope), [scope]);
  const exit = useBack('kana');
  return <TypedDrill items={items} note={ui.typeRomaji} label={ui.romaji} onAgain={onAgain} exitLabel={ui.back} onExit={exit} />;
}

export function KanaQuiz() {
  const { key } = useLocation();
  return <KanaQuizScreen key={key} />;
}

function KanaQuizScreen() {
  const ui = useWebUi();
  const t = useT();
  const scopeOptions = SCOPES.map((value) => ({
    value,
    label: value === 'all' ? t('all') : value === 'hiragana' ? 'Hiragana' : 'Katakana',
  }));
  const [scope, setScope] = useState<Scope>('all');
  const [round, setRound] = useState(0);
  return (
    <SessionFrame route="kanaquiz" fallback="kana">
      {/* mengganti cakupan memulai putaran baru */}
      <PillGroup label={ui.scope} options={scopeOptions} value={scope} onChange={setScope} />
      <Round key={`${scope}-${round}`} scope={scope} onAgain={() => setRound(round + 1)} />
    </SessionFrame>
  );
}
