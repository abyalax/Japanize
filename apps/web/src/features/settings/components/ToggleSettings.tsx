import type { Settings } from '@japanize/shared';
import { Card } from '@/components/Card';
import { Toggle } from '@/components/Toggle';

type ToggleKey = 'shuffle' | 'typo' | 'hints' | 'strict' | 'timer' | 'sound' | 'audio' | 'hideRomaji';

const TOGGLES: readonly { key: ToggleKey; label: string; note?: string; unavailable?: boolean }[] = [
  { key: 'shuffle', label: 'Shuffle' },
  { key: 'typo', label: 'Typo tolerance' },
  { key: 'hints', label: 'Hints' },
  // field-nya ada di Settings bersama, tetapi belum ada engine yang membacanya
  { key: 'strict', label: 'Strict mode', note: 'Not available yet', unavailable: true },
  { key: 'timer', label: 'Timer', note: 'Show time spent on each question' },
  { key: 'sound', label: 'Sound effects' },
  { key: 'audio', label: 'Pronunciation audio' },
  { key: 'hideRomaji', label: 'Hide romaji' },
];

export function ToggleSettings({ settings, onChange }: { settings: Settings; onChange: (patch: Partial<Settings>) => void }) {
  return (
    // space-y-5: jarak cukup agar area klik 44px tiap toggle tidak saling menimpa
    <Card className="space-y-5">
      {TOGGLES.map(({ key, label, note, unavailable }) => (
        <div key={key} className="flex items-center justify-between gap-3">
          <div>
            <span className="text-sm font-medium">{label}</span>
            {note && <p className="text-xs text-muted-foreground">{note}</p>}
          </div>
          <Toggle
            label={label}
            checked={!unavailable && settings[key]}
            disabled={unavailable}
            onChange={(checked) => onChange({ [key]: checked })}
          />
        </div>
      ))}
    </Card>
  );
}
