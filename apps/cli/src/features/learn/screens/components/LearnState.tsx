/** Pemilih layar per state machine: memetakan FlowState ke komponen view yang sesuai. */
import type { FlowState, RoadmapView } from '@japanize/onboarding';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../../shared/lib/theme.js';
import { useCliText } from '../../../../shell/useCliText.js';
import type { LearnHost } from '../../../onboarding/host.js';
import { clamp } from '../../controllers/cursor.js';
import type { MenuItem } from '../../controllers/menu.js';
import { type FlatRoadmap, unitLabel } from '../../lib/format.js';
import { Briefing } from './Briefing.js';
import { DataGuide } from './DataGuide.js';
import { Results } from './Results.js';
import { Roadmap } from './Roadmap.js';
import { Keys, Title } from './Shared.js';
import { StartChoice, Welcome } from './Welcome.js';

export interface LearnStateProps {
  host: LearnHost;
  state: FlowState;
  cursor: number;
  menu: MenuItem[] | null;
  roadmap: RoadmapView | null;
  flat: FlatRoadmap | null;
  size: number;
}

export function LearnState({ host, state, cursor, menu, roadmap, flat, size }: LearnStateProps): React.JSX.Element {
  const text = useCliText();
  const { engine } = host;
  switch (state.name) {
    case 'welcome':
      return <Welcome view={engine.welcome()} cursor={cursor} items={menu ?? []} />;
    case 'startChoice':
      return (
        <StartChoice
          fallback={state.fallback}
          readyLevels={engine.welcome().data.readyLevels}
          cursor={cursor}
          items={menu ?? []}
        />
      );
    case 'dataCheck':
      return <DataGuide title={text.roadmapTitle} hint={text.recheckHint} />;
    case 'roadmap': {
      if (!roadmap || !flat) return <DataGuide title={text.roadmapTitle} hint={text.backOnly} />;
      const selected = flat.steps[cursor];
      const lineIndex = flat.lines.findIndex((l) => l.kind === 'row' && l.step === selected);
      const top = clamp(lineIndex - Math.floor(size / 2), flat.lines.length - size);
      return <Roadmap view={roadmap} lines={flat.lines} cursor={cursor} top={top} size={size} />;
    }
    case 'briefing': {
      const view = engine.briefing(state.ref, state.mode);
      return (
        <Briefing
          view={view}
          cursor={cursor}
          items={menu ?? []}
          levelText={`${view.step.unit.level} · Unit ${view.step.round}`}
        />
      );
    }
    case 'running':
      return (
        <Box flexDirection="column">
          <Title title={`${unitLabel(state.ref)} sedang berjalan`} />
          <Box marginTop={1}>
            <Text dimColor>{state.launch.command}</Text>
          </Box>
          <Box marginTop={1}>
            <Keys text="Esc batalkan sesi" />
          </Box>
        </Box>
      );
    case 'result':
      return <Results view={state.view} cursor={cursor} items={menu ?? []} />;
    case 'completed':
      return <Completed />;
  }
}

function Completed(): React.JSX.Element {
  const text = useCliText();
  return (
    <Box flexDirection="column">
      <Title title={text.allDoneTitle} />
      <Box marginTop={1} flexDirection="column">
        <Text color={PALETTE.ok}>{text.allDoneBody}</Text>
        <Text dimColor>{text.newContentNote}</Text>
      </Box>
      <Box marginTop={1}>
        <Keys text={text.enterEscMap} />
      </Box>
    </Box>
  );
}
