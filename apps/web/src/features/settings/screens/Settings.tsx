import { Card, SectionHeading } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';
import { ErrorState, LoadingRows } from '@/components/States';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SIDEBAR_VARIANTS, type SidebarVariant, useSidebarVariant } from '@/lib/sidebarVariant';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { DataSettings } from '../components/DataSettings';
import { QuizSettings } from '../components/QuizSettings';
import { ToggleSettings } from '../components/ToggleSettings';
import { useSettings } from '../hooks/useSettings';

const LABELS: Record<SidebarVariant, string> = { sidebar: 'Fixed', floating: 'Floating', inset: 'Inset' };
const OPTIONS = SIDEBAR_VARIANTS.map((value) => ({ value, label: LABELS[value] }));

/** Tampilan disimpan di localStorage, jadi tetap bisa diubah walau database gagal dibuka. */
function Appearance() {
  const desktop = useIsDesktop();
  const [variant, setVariant] = useSidebarVariant();
  return (
    <>
      <Card>
        <SectionHeading title="Theme" />
        <ThemeToggle />
      </Card>
      {desktop && (
        <Card>
          <SectionHeading title="Sidebar style" subtitle="Press Ctrl+B or Cmd+B to show or hide it." />
          <PillGroup label="Sidebar style" options={OPTIONS} value={variant} onChange={setVariant} />
        </Card>
      )}
    </>
  );
}

export function Settings() {
  const { status, retry, settings, lessons, customDeck, saveFailed, change } = useSettings();

  // pelajaran yang dipilih bisa tidak ada lagi di deck baru
  const onDeckChanged = () => {
    change({ lessons: 'all' });
    retry();
  };

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      {status === 'loading' && <LoadingRows />}
      {status === 'error' && <ErrorState message="Your settings could not be loaded." onRetry={retry} />}
      {saveFailed && (
        <p role="alert" className="text-sm text-error">
          Your last change could not be saved.
        </p>
      )}
      {settings && (
        <>
          <QuizSettings settings={settings} lessons={lessons} onChange={change} />
          <ToggleSettings settings={settings} onChange={change} />
        </>
      )}
      <Appearance />
      {settings && <DataSettings customDeck={customDeck} onDeckChanged={onDeckChanged} />}
    </div>
  );
}
