import { grammarProvider } from './grammar';
import { historyProvider } from './history';
import { overviewProvider } from './overview';
import { reviewProvider } from './review';
import type { ReportProvider } from './types';
import { vocabularyProvider } from './vocabulary';

/** Belum ada data kanji: tab tetap tampil sebagai "Coming soon" sampai host memasang providernya (§10.4). */
const kanjiPlaceholder: ReportProvider = {
  id: 'kanji',
  label: 'Kanji',
  available: () => false,
  build: () => {
    throw new Error('kanji report has no provider');
  },
};

const BUILT_IN: readonly ReportProvider[] = [
  overviewProvider,
  kanjiPlaceholder,
  vocabularyProvider,
  grammarProvider,
  reviewProvider,
  historyProvider,
];

/** `extra` menimpa report bawaan dengan id sama (di posisi yang sama), sisanya ditambahkan di akhir. */
export function createRegistry(extra: readonly ReportProvider[] = []): ReportProvider[] {
  const byId = new Map(BUILT_IN.map((p) => [p.id, p]));
  for (const provider of extra) byId.set(provider.id, provider);
  return [...byId.values()].map((p, i) => ({ ...p, hotkey: p.hotkey ?? (i < 9 ? String(i + 1) : undefined) }));
}
