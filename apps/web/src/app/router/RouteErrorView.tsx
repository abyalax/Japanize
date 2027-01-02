import { PATHS } from '@japanize/router';
import { useNavigate } from 'react-router';
import { ErrorState } from '@/components/States';
import { useT } from '@/lib/i18n';

export function RouteErrorView() {
  const t = useT();
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-md px-4 py-5">
      <ErrorState message={t('routeFailed')} onRetry={() => void navigate(PATHS.dashboard, { replace: true })} />
    </div>
  );
}
