import { Card, SectionHeading } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SIDEBAR_VARIANTS, type SidebarVariant, useSidebarVariant } from '@/lib/sidebarVariant';
import { useIsDesktop } from '@/lib/useIsDesktop';

const LABELS: Record<SidebarVariant, string> = { sidebar: 'Fixed', floating: 'Floating', inset: 'Inset' };
const OPTIONS = SIDEBAR_VARIANTS.map((value) => ({ value, label: LABELS[value] }));

/** Baru bagian tampilan; pengaturan latihan menyusul di P14. */
export function Settings() {
  const desktop = useIsDesktop();
  const [variant, setVariant] = useSidebarVariant();
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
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
    </div>
  );
}
