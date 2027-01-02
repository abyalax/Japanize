import type { WebStringKey } from '@japanize/i18n';
import type { Mode } from '@japanize/shared';
import { PillGroup } from '@/components/PillGroup';
import { Toggle } from '@/components/Toggle';
import { useT, useWebUi } from '@/lib/i18n';
import { lengthChoices } from '@/lib/sessionLength';
import { SESSION_LENGTHS } from '../hooks/useDashboard';
import { SectionLabel } from './SectionLabel';

// data bawaan baru berisi N5; level lain diaktifkan setelah ada isinya
const LEVELS = [
  { value: 'N5', label: 'N5' },
  { value: 'N4', label: 'N4', disabled: true },
  { value: 'N3', label: 'N3', disabled: true },
] as const;

export function LevelAndLength({ count, onCount }: { count: number; onCount: (count: number) => void }) {
  const t = useT();
  const ui = useWebUi();
  // pilihan dari Settings (mis. 20 atau semua) tetap terlihat di sini
  const lengths = lengthChoices(SESSION_LENGTHS, count).map((length) => ({
    value: String(length),
    label: length === 0 ? t('lengthAll') : t('lengthN', { n: length }),
  }));
  return (
    <div className="space-y-6">
      <div className="space-y-2.5">
        <SectionLabel title={ui.jlptLevel} note={ui.n4n3Soon} />
        <PillGroup label={ui.jlptLevelLabel} options={LEVELS} value="N5" onChange={() => {}} />
      </div>
      <div className="space-y-2.5">
        <SectionLabel title={ui.sessionLength} />
        <PillGroup
          label={ui.sessionLengthLabel}
          options={lengths}
          value={String(count)}
          onChange={(value) => onCount(Number(value))}
        />
      </div>
    </div>
  );
}

const MODE_KEY = { choice: 'modePracticeChoice', type: 'modePracticeType', flash: 'modePracticeFlash' } as const satisfies Record<
  Mode,
  WebStringKey
>;
const MODE_VALUES: readonly Mode[] = ['choice', 'type', 'flash'];

export function ModePicker({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  const t = useT();
  const ui = useWebUi();
  return (
    <div className="space-y-2.5">
      <SectionLabel title={ui.answerMode} />
      <PillGroup
        label={ui.answerModeLabel}
        options={MODE_VALUES.map((value) => ({ value, label: t(MODE_KEY[value]) }))}
        value={mode}
        onChange={onMode}
      />
    </div>
  );
}

export interface SwitchRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function SwitchRow({ title, description, checked, onChange }: SwitchRowProps) {
  return (
    <div className="flex items-center gap-3">
      <Toggle label={title} checked={checked} onChange={onChange} />
      <div>
        <p className="text-sm font-medium leading-none">{title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
