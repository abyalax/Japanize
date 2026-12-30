/**
 * Layar belajar (P6.4.1): satu layar untuk seluruh alur onboarding. Yang tampil ditentukan oleh state
 * machine di `@japanize/onboarding` (welcome → startChoice → roadmap → briefing → running → result → completed);
 * layar ini hanya merangkai controller (learn/controller) dan komponen view (learn/components).
 */
import { Box, Text } from 'ink';
import type React from 'react';
import type { LearnHost } from '../../../features/onboarding/host.js';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useLearnController } from '../controllers/useLearnController.js';
import { LearnState } from './components/LearnState.js';
import { ResetConfirmation } from './components/ResetConfirmation.js';

export interface LearnProps {
  host: LearnHost;
  /** false saat command palette terbuka: tombol milik palette */
  active: boolean;
  /** Esc dari layar akar (peta / panduan data) */
  onClose: () => void;
  onKana?: (screen: 'kana' | 'kanaquiz') => void;
}

export function Learn({ host, active, onClose, onKana }: LearnProps): React.JSX.Element {
  const ctrl = useLearnController({ host, active, onClose, onKana });
  return (
    <Box flexDirection="column" paddingX={1}>
      {ctrl.confirming ? (
        <ResetConfirmation />
      ) : (
        <LearnState
          host={host}
          state={ctrl.state}
          cursor={ctrl.cursor}
          menu={ctrl.menu}
          roadmap={ctrl.roadmap}
          flat={ctrl.flat}
          size={ctrl.size}
        />
      )}
      {ctrl.notice && (
        <Box marginTop={1}>
          <Text color={PALETTE.warn}>{ctrl.notice}</Text>
        </Box>
      )}
    </Box>
  );
}
