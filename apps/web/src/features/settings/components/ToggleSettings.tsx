import { SETTINGS_TEXT, type SettingsText } from '@japanize/i18n';
import type { Settings } from '@japanize/shared';
import { Card } from '@/components/Card';
import { Toggle } from '@/components/Toggle';
import { useMessages } from '@/lib/i18n';

type ToggleKey = 'shuffle' | 'typo' | 'hints' | 'strict' | 'timer' | 'sound' | 'audio' | 'hideRomaji';

/** Field `strict` ada di Settings bersama, tetapi belum ada engine yang membacanya. */
const TOGGLES: readonly { key: ToggleKey; label: keyof SettingsText; note?: keyof SettingsText; unavailable?: boolean }[] = [
  { key: 'shuffle', label: 'shuffle' },
  { key: 'typo', label: 'typo' },
  { key: 'hints', label: 'hints' },
  { key: 'strict', label: 'strict', note: 'strictNote', unavailable: true },
  { key: 'timer', label: 'timer', note: 'timerNote' },
  { key: 'sound', label: 'sound' },
  { key: 'audio', label: 'audio' },
  { key: 'hideRomaji', label: 'hideRomaji' },
];

export function ToggleSettings({ settings, onChange }: { settings: Settings; onChange: (patch: Partial<Settings>) => void }) {
  const text = useMessages(SETTINGS_TEXT);
  return (
    // space-y-5: jarak cukup agar area klik 44px tiap toggle tidak saling menimpa
    <Card className="space-y-5">
      {TOGGLES.map(({ key, label, note, unavailable }) => (
        <div key={key} className="flex items-center justify-between gap-3">
          <div>
            <span className="text-sm font-medium">{text[label]}</span>
            {note && <p className="text-xs text-muted-foreground">{text[note]}</p>}
          </div>
          <Toggle
            label={text[label]}
            checked={!unavailable && settings[key]}
            disabled={unavailable}
            onChange={(checked) => onChange({ [key]: checked })}
          />
        </div>
      ))}
    </Card>
  );
}
