import { kana, type Question, type Result } from '@japanize/core';
import type { WebStringKey } from '@japanize/i18n';
import type { Mode } from '@japanize/shared';
import { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/Card';
import { Icon } from '@/components/icons';
import { BigPrompt } from '@/components/Practice';
import { useT } from '@/lib/i18n';
import { ChoiceAnswers } from './ChoiceAnswers';
import { Feedback } from './Feedback';
import { FlashAnswer } from './FlashAnswer';
import { TypedAnswer } from './TypedAnswer';

const HEADING_KEY = { choice: 'headSelect', type: 'headType', flash: 'headRecall' } as const satisfies Record<Mode, WebStringKey>;

export interface QuestionCardProps {
  mode: Mode;
  question: Question;
  /** undefined selama belum dijawab */
  result: Result | undefined;
  showRomaji: boolean;
  /** null bila hint dimatikan */
  onHint: (() => string | null) | null;
  /** null bila audio dimatikan atau tidak ada suara ja-JP */
  speak: ((text: string) => void) | null;
  last: boolean;
  onChoose: (position: number) => void;
  onSubmit: (text: string) => void;
  onGrade: (ok: boolean) => void;
  onSkip: () => void;
  onNext: () => void;
  onExit: () => void;
}

/** Satu soal. Beri `key` per soal supaya jawaban dan hint ikut ter-reset. */
export function QuestionCard(props: QuestionCardProps) {
  const t = useT();
  const { mode, question, result, showRomaji, onHint, speak, last, onNext, onExit } = props;
  const [hint, setHint] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const next = useRef<HTMLButtonElement>(null);
  const answered = result !== undefined;
  const japanesePrompt = question.direction === 'ja-meaning';

  useEffect(() => {
    if (answered) next.current?.focus();
  }, [answered]);

  const romajiOf = (text: string) => (showRomaji ? (kana.toRomaji(text) ?? undefined) : undefined);
  // arah id-ja: suara baru tersedia setelah jawaban terlihat, supaya tidak membocorkannya
  const spoken = japanesePrompt ? question.prompt : answered || revealed ? question.shown[0] : undefined;

  return (
    <Card className="space-y-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t(HEADING_KEY[mode])}</p>
        {speak && spoken && (
          <button
            type="button"
            onClick={() => speak(spoken)}
            className="btn-secondary flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium"
          >
            <Icon name="sound" size={16} />
            {t('listen')}
          </button>
        )}
      </div>

      <div className="text-center">
        <BigPrompt
          prompt={question.prompt}
          lang={japanesePrompt ? 'ja' : 'id'}
          note={japanesePrompt ? romajiOf(question.prompt) : undefined}
        />
        {hint ? (
          <p className="surface-soft inline-block rounded-lg px-3 py-1.5 text-xs">{hint}</p>
        ) : (
          onHint &&
          !answered &&
          !revealed && (
            <button
              type="button"
              onClick={() => setHint(onHint())}
              className="text-xs font-medium text-muted-foreground underline underline-offset-4"
            >
              {t('showHint')}
            </button>
          )
        )}
      </div>

      {mode === 'choice' && <ChoiceAnswers question={question} result={result} romajiOf={romajiOf} onChoose={props.onChoose} />}
      {mode === 'type' && <TypedAnswer question={question} answered={answered} onSubmit={props.onSubmit} onSkip={props.onSkip} />}
      {mode === 'flash' && !answered && (
        <FlashAnswer
          question={question}
          revealed={revealed}
          romajiOf={romajiOf}
          onReveal={() => setRevealed(true)}
          onGrade={props.onGrade}
          onSkip={props.onSkip}
        />
      )}

      {result && <Feedback question={question} result={result} showRomaji={showRomaji} />}

      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onExit}
          className="text-xs font-medium text-muted-foreground underline-offset-4 hover:underline"
        >
          ← {t('exitSession')}
        </button>
        {answered && (
          <button ref={next} type="button" onClick={onNext} className="btn-primary rounded-xl px-6 py-2.5 text-sm font-semibold">
            {last ? t('seeResults') : t('nextQuestion')}
          </button>
        )}
      </div>
    </Card>
  );
}
