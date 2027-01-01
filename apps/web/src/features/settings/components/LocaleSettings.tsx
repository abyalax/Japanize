import type { Locale, Settings } from '@japanize/shared';
import { Card, SectionHeading } from '@/components/Card';
import { PillGroup, type PillOption } from '@/components/PillGroup';

const LOCALES: readonly PillOption<Locale>[] = [
  { value: 'id', label: 'Indonesia' },
  { value: 'en', label: 'English' },
];

export interface LocaleSettingsProps {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}

export function LocaleSettings({ settings, onChange }: LocaleSettingsProps) {
  return (
    <Card>
      <SectionHeading title="Language" subtitle="Select interface language" />
      <PillGroup label="Language" options={LOCALES} value={settings.locale} onChange={(locale) => onChange({ locale })} />
    </Card>
  );
}
