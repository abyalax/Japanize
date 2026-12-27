/**
 * Layar belajar (P6.4.1): satu layar untuk seluruh alur onboarding. Yang tampil ditentukan oleh state
 * machine di `@japanize/onboarding` (welcome → startChoice → roadmap → briefing → running → result → completed);
 * layar ini hanya membaca view-model dan mengirim event lewat LearnHost.
 */
import { type FlowState, type JlptLevel, refKey, type Step } from '@japanize/onboarding';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { PALETTE } from '../lib/theme.js';
import type { LearnHost } from '../onboarding/host.js';
import { useViewport } from '../shell/ScrollViewport.js';
import { modeName, unitLabel } from './learn/format.js';
import {
  Briefing,
  Completed,
  ConfirmReset,
  DataGuide,
  Keys,
  levelItems,
  type MenuItem,
  optionItem,
  Result,
  Roadmap,
  roadmapLines,
  StartChoice,
  Title,
  Welcome,
} from './learn/parts.js';

export interface LearnProps {
  host: LearnHost;
  /** false saat command palette terbuka: tombol milik palette */
  active: boolean;
  /** Esc dari layar akar (peta / panduan data) */
  onClose: () => void;
}

const clamp = (value: number, max: number): number => Math.max(0, Math.min(value, Math.max(0, max)));

/** Baris menu yang tampil untuk state saat ini (null bila state tidak punya menu). */
function menuFor(host: LearnHost, state: FlowState): MenuItem[] | null {
  const { engine } = host;
  switch (state.name) {
    case 'welcome': {
      const view = engine.welcome();
      return [...levelItems(view.levels), { key: 'skip', label: 'Lewati pengantar', hint: `mulai di ${view.recommendedLevel}` }];
    }
    case 'startChoice': {
      if (state.fallback) {
        return [
          { key: 'offered', label: `Mulai dari ${state.fallback.offered}`, hint: 'disarankan' },
          { key: 'other', label: 'Pilih level lain' },
          { key: 'skip', label: 'Lewati pengantar' },
        ];
      }
      return [...levelItems(engine.welcome().levels), { key: 'skip', label: 'Lewati pengantar' }];
    }
    case 'briefing': {
      const view = engine.briefing(state.ref, state.mode);
      return [
        { key: 'start', label: 'Mulai', hint: `setara  ${view.launch.command}`, dim: !view.canStart },
        ...(view.modes.length > 1
          ? [{ key: 'mode', label: 'Ubah mode', hint: view.modes.map((m) => modeName(m)).join(' / ') }]
          : []),
        { key: 'map', label: 'Kembali ke peta' },
      ];
    }
    case 'result':
      return state.view.options.map((o) => optionItem(o, state.view));
    default:
      return null;
  }
}

function initialCursor(host: LearnHost, state: FlowState): number {
  if (state.name === 'welcome')
    return Math.max(
      0,
      host.engine.welcome().levels.findIndex((l) => l.recommended),
    );
  if (state.name === 'roadmap') {
    const { steps } = roadmapLines(host.engine.roadmap());
    return Math.max(
      0,
      steps.findIndex((s) => s.isNext),
    );
  }
  return 0;
}

// biome-ignore lint/complexity/noExcessiveLinesPerFunction: satu layar dengan banyak state; dipecah ke parts.tsx
export function Learn({ host, active, onClose }: LearnProps): React.JSX.Element {
  useSyncExternalStore(host.subscribe, host.getVersion);
  const { engine } = host;
  const { height: viewportHeight } = useViewport();
  const state = engine.state();
  const confirming = host.confirmingReset;

  const stateKey = `${state.name}:${'ref' in state ? refKey(state.ref) : ''}:${confirming}`;
  const [position, setPosition] = useState({ key: stateKey, index: initialCursor(host, state) });
  const cursor = position.key === stateKey ? position.index : initialCursor(host, state);
  const move = (next: number, max: number) => setPosition({ key: stateKey, index: clamp(next, max) });
  const [notice, setNotice] = useState<string | null>(null);

  // Sesi yang tertinggal tanpa layar sesi (mis. perintah launch ditolak): kembali ke briefing.
  useEffect(() => {
    if (state.name === 'running' && !host.link) host.settle();
  }, [state.name, host]);

  const menu = confirming ? null : menuFor(host, state);
  const roadmap = state.name === 'roadmap' ? engine.roadmap() : null;
  const flat = roadmap && !roadmap.empty ? roadmapLines(roadmap) : null;
  const size = Math.max(6, viewportHeight - 5);

  const itemCount = flat ? flat.steps.length : (menu?.length ?? 0);

  useInput(
    (input, key) => {
      setNotice(null);
      if (confirming) {
        if (input.toLowerCase() === 'y') host.confirmReset(true);
        else if (input.toLowerCase() === 'n' || key.escape) host.confirmReset(false);
        return;
      }
      if (key.upArrow) return move(cursor - 1, itemCount - 1);
      if (key.downArrow) return move(cursor + 1, itemCount - 1);
      onKey(input, key);
    },
    { isActive: active },
  );

  function chooseFromMenu(): void {
    const item = menu?.[cursor];
    if (!item) return;
    switch (state.name) {
      case 'welcome':
      case 'startChoice': {
        if (item.key === 'skip') host.dispatch({ type: 'skip' });
        else if (item.key === 'offered') host.dispatch({ type: 'enter' });
        else if (item.key === 'other') host.dispatch({ type: 'back' });
        else host.dispatch({ type: 'choose', level: item.key as JlptLevel });
        return;
      }
      case 'briefing': {
        const view = engine.briefing(state.ref, state.mode);
        if (item.key === 'start') {
          if (view.canStart) host.dispatch({ type: 'enter' });
          else setNotice('Unit ini belum bisa dimulai.');
        } else if (item.key === 'mode') {
          const modes = view.modes;
          const index = modes.indexOf(view.mode ?? '');
          host.dispatch({ type: 'setMode', mode: modes[(index + 1) % modes.length] });
        } else host.dispatch({ type: 'back' });
        return;
      }
      case 'result':
        host.dispatch({ type: 'pick', option: state.view.options[cursor].id });
        return;
      default:
    }
  }

  function onKey(input: string, key: { return?: boolean; escape?: boolean }): void {
    switch (state.name) {
      case 'welcome':
      case 'startChoice':
      case 'briefing':
      case 'result':
        if (key.return) chooseFromMenu();
        else if (key.escape) host.dispatch({ type: 'back' });
        return;
      case 'dataCheck':
        if (key.return) host.dispatch({ type: 'enter' });
        else if (key.escape) onClose();
        return;
      case 'roadmap':
        if (key.escape) onClose();
        else if (input === 'v') host.dispatch({ type: 'toggleStrategy' });
        else if (key.return && flat) openStep(flat.steps[cursor]);
        return;
      case 'running':
        if (key.escape) host.settle();
        return;
      case 'completed':
        if (key.return || key.escape) host.dispatch({ type: 'enter' });
        return;
    }
  }

  function openStep(step: Step | undefined) {
    if (!step) return;
    if (step.status === 'unavailable') return setNotice(`${unitLabel(step.ref)} belum tersedia (segera hadir).`);
    host.dispatch({ type: 'open', ref: step.ref });
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      {confirming ? <ConfirmReset /> : renderState()}
      {notice && (
        <Box marginTop={1}>
          <Text color={PALETTE.warn}>{notice}</Text>
        </Box>
      )}
    </Box>
  );

  function renderState(): React.JSX.Element {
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
        return <DataGuide title="Peta Belajar" hint="Enter cek ulang    Esc kembali" />;
      case 'roadmap': {
        if (!roadmap || !flat) return <DataGuide title="Peta Belajar" hint="Esc kembali" />;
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
        return <Result view={state.view} cursor={cursor} items={menu ?? []} />;
      case 'completed':
        return <Completed />;
    }
  }
}
