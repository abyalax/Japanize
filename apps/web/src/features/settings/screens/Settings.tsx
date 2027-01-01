import { SETTINGS_TEXT } from '@japanize/i18n';
import { Card, SectionHeading } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';
import { ErrorState, LoadingRows } from '@/components/States';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useMessages } from '@/lib/i18n';
import {
  SIDEBAR_COLLAPSIBLES,
  SIDEBAR_VARIANTS,
  type SidebarCollapsible,
  type SidebarVariant,
  useSidebarCollapsible,
  useSidebarVariant,
} from '@/lib/sidebarVariant';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { DataSettings } from '../components/DataSettings';
import { LocaleSettings } from '../components/LocaleSettings';
import { QuizSettings } from '../components/QuizSettings';
import { ToggleSettings } from '../components/ToggleSettings';
import { useSettings } from '../hooks/useSettings';

/** Tampilan disimpan di localStorage, jadi tetap bisa diubah walau database gagal dibuka. */
function Appearance() {
  const text = useMessages(SETTINGS_TEXT);
  const desktop = useIsDesktop();
  const labels: Record<SidebarVariant, string> = {
    sidebar: text.sidebarFixed,
    floating: text.sidebarFloating,
    inset: text.sidebarInset,
  };
  const options = SIDEBAR_VARIANTS.map((value) => ({ value, label: labels[value] }));
  const collapseLabels: Record<SidebarCollapsible, string> = {
    icon: text.collapseIcon,
    offcanvas: text.collapseOffcanvas,
    none: text.collapseNone,
  };
  const collapseOptions = SIDEBAR_COLLAPSIBLES.map((value) => ({ value, label: collapseLabels[value] }));
  const [variant, setVariant] = useSidebarVariant();
  const [collapsible, setCollapsible] = useSidebarCollapsible();
  return (
    <>
      <Card>
        <SectionHeading title={text.theme} />
        <ThemeToggle />
      </Card>
      {desktop && (
        <Card>
          <SectionHeading title={text.sidebarStyle} subtitle={text.sidebarStyleHint} />
          <PillGroup label={text.sidebarStyle} options={options} value={variant} onChange={setVariant} />
          <SectionHeading title={text.sidebarCollapse} subtitle={text.sidebarCollapseHint} />
          <PillGroup label={text.sidebarCollapse} options={collapseOptions} value={collapsible} onChange={setCollapsible} />
        </Card>
      )}
    </>
  );
}

export function Settings() {
  const { status, retry, settings, lessons, customDeck, saveFailed, change } = useSettings();
  const text = useMessages(SETTINGS_TEXT);

  // pelajaran yang dipilih bisa tidak ada lagi di deck baru
  const onDeckChanged = () => {
    change({ lessons: 'all' });
    retry();
  };

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      {status === 'loading' && <LoadingRows />}
      {status === 'error' && <ErrorState message={text.loadFailed} onRetry={retry} />}
      {saveFailed && (
        <p role="alert" className="text-sm text-error">
          {text.saveFailed}
        </p>
      )}
      {settings && (
        <>
          <LocaleSettings settings={settings} onChange={change} />
          <QuizSettings settings={settings} lessons={lessons} onChange={change} />
          <ToggleSettings settings={settings} onChange={change} />
        </>
      )}
      <Appearance />
      {settings && <DataSettings customDeck={customDeck} onDeckChanged={onDeckChanged} />}
    </div>
  );
}
