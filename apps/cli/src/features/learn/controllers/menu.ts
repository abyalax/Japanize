/** Baris menu per state layar belajar, dibangun dari view-model engine (tanpa Ink). */
import type { FlowState, LevelOption, ResultOption, ResultView } from '@japanize/onboarding';
import type { LearnHost } from '../../../features/onboarding/host.js';
import { LEVEL_DESCRIPTION, modeName, unitLabel } from '../lib/format.js';

export interface MenuItem {
  key: string;
  label: string;
  hint?: string;
  dim?: boolean;
}

function levelHint(option: LevelOption): string {
  if (!option.ready) return 'segera hadir';
  return option.recommended ? 'disarankan · siap' : 'siap';
}

export function levelItems(levels: readonly LevelOption[]): MenuItem[] {
  return levels.map((l) => ({
    key: l.level,
    label: `${l.level}   ${LEVEL_DESCRIPTION[l.level]}`,
    hint: levelHint(l),
    dim: !l.ready,
  }));
}

export function optionItem(option: ResultOption, view: ResultView): MenuItem {
  const next = view.next;
  switch (option.id) {
    case 'continue':
      return { key: option.id, label: next ? `Lanjut ke ${unitLabel(next.ref)}` : 'Selesai', hint: next?.unit.title };
    case 'retry-weak':
      return { key: option.id, label: 'Ulangi kata yang salah', hint: option.command };
    case 'retry':
      return { key: option.id, label: 'Ulangi', hint: option.command };
    case 'easier-mode':
      return { key: option.id, label: `Coba mode ${modeName(option.mode)}`, hint: 'lebih ringan' };
    case 'continue-anyway':
      return { key: option.id, label: 'Lanjut tanpa lulus', hint: 'tidak disarankan', dim: true };
    case 'resume':
      return { key: option.id, label: 'Lanjutkan', hint: 'selesaikan semua soal' };
    case 'map':
      return { key: option.id, label: 'Kembali ke peta' };
  }
}

/** Baris menu yang tampil untuk state saat ini (null bila state tidak punya menu). */
export function menuFor(host: LearnHost, state: FlowState): MenuItem[] | null {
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
