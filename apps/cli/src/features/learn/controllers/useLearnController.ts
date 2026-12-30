/**
 * Controller layar belajar: state Ink (kursor, notifikasi), input keyboard, dan aksi yang dikirim ke LearnHost.
 * Komponen hanya membaca hasilnya; alur tetap milik state machine di @japanize/onboarding.
 */
import { type FlowState, type JlptLevel, type RoadmapView, refKey, type Step } from '@japanize/onboarding';
import { useInput } from 'ink';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { LearnHost } from '../../../features/onboarding/host.js';
import { useViewport } from '../../../shell/ScrollViewport.js';
import { type FlatRoadmap, roadmapLines, unitLabel } from '../lib/format.js';
import { clamp, initialCursor } from './cursor.js';
import { type MenuItem, menuFor } from './menu.js';

export interface LearnControllerOptions {
  host: LearnHost;
  /** false saat command palette terbuka: tombol milik palette */
  active: boolean;
  /** Esc dari layar akar (peta / panduan data) */
  onClose: () => void;
  /** buka tabel kana atau kuis kana */
  onKana?: (screen: 'kana' | 'kanaquiz') => void;
}

export interface LearnController {
  state: FlowState;
  confirming: boolean;
  cursor: number;
  menu: MenuItem[] | null;
  roadmap: RoadmapView | null;
  flat: FlatRoadmap | null;
  size: number;
  notice: string | null;
}

export function useLearnController({ host, active, onClose, onKana }: LearnControllerOptions): LearnController {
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
      if (['welcome', 'startChoice', 'roadmap', 'briefing', 'dataCheck'].includes(state.name)) {
        if (input === 'k') return onKana?.('kana');
        if (input === 'u') return onKana?.('kanaquiz');
      }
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

  return { state, confirming, cursor, menu, roadmap, flat, size, notice };
}
