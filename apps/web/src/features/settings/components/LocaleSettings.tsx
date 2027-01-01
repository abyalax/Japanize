import { SETTINGS_TEXT } from '@japanize/i18n';
import type { Locale, Settings } from '@japanize/shared';
import { Card, SectionHeading } from '@/components/Card';
import { PillGroup, type PillOption } from '@/components/PillGroup';
import { useMessages } from '@/lib/i18n';

export interface LocaleSettingsProps {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}

export function LocaleSettings({ settings, onChange }: LocaleSettingsProps) {
  const text = useMessages(SETTINGS_TEXT);
  const locales: readonly PillOption<Locale>[] = [
    { value: 'id', label: text.indonesia },
    { value: 'en', label: text.english },
  ];
  return (
    <Card>
      <SectionHeading title={text.language} subtitle={text.languageDescription} />
      <PillGroup label={text.language} options={locales} value={settings.locale} onChange={(locale) => onChange({ locale })} />
    </Card>
  );
}
