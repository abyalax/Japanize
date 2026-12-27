import { PATHS } from '@japanize/router';
import { useNavigate } from 'react-router';
import { ErrorState } from '@/components/States';

export function RouteErrorView() {
  const navigate = useNavigate();
  return (
    <main className="mx-auto max-w-md px-4 py-5">
      <ErrorState message="This page failed to load." onRetry={() => void navigate(PATHS.dashboard, { replace: true })} />
    </main>
  );
}
