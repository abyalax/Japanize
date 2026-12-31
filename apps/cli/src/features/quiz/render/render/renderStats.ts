/** Teks statis `japanize run stats` (P7.7.1): pasangan "kunci  nilai" dari view-model dashboard. */

interface StatLike {
  id: string;
  value: string;
}

type Item = Record<string, string | number | boolean | undefined>;

const items = (value: unknown): Item[] => (Array.isArray(value) ? (value as Item[]) : []);
const snake = (id: string) => id.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const row = (key: string, value: unknown) => `  ${key.padEnd(16)} ${String(value ?? '-')}`;
const percent = (value: unknown, count: unknown) => (Number(count) > 0 ? `${Number(value).toFixed(0)}%` : '-');

const BODY: Record<string, (v: Record<string, unknown>) => string[]> = {
  overview: (v) => [
    ...[...(v.headline as StatLike[]), ...(v.insights as StatLike[])].map((s) => row(snake(s.id), s.value)),
    ...items(v.topDecks).map((d) => row(`top_deck_${d.rank}`, `${d.label} (${d.cards} cards)`)),
  ],
  vocabulary: (v) => [
    ...Object.entries(v.totals as Item).map(([key, value]) => row(snake(key), value)),
    ...items(v.decks).map(
      (d) => `  ${d.label}: ${d.started}/${d.cards} started, ${d.mastered} mastered, ${percent(d.accuracy, d.answers)}`,
    ),
    ...items(v.weakest).map((w) => `  weak: ${w.label} (${w.hint ?? '-'}) seen ${w.seen}, ${percent(w.accuracy, w.seen)}`),
  ],
  grammar: (v) => [
    row('practiced', `${v.practiced}/${v.totalPatterns}`),
    row('accuracy', percent(v.accuracy, v.practiced)),
    row('mistakes', v.mistakesLogged),
    ...items(v.patterns).map((p) => `  ${p.id}: ${percent(p.accuracy, p.seen)} (${p.seen} tries)`),
    ...items(v.mistakeTypes).map((m) => row(`mistake_${m.kind}`, m.count)),
  ],
  review: (v) => [
    row('due_now', v.dueNow),
    row('due_7_days', v.dueWithinWindow),
    ...items(v.forecast).map((f) => row(String(f.date), f.count)),
    row('retention', (v.retention as Item).value ?? `- (${(v.retention as Item).reason})`),
  ],
  history: (v) => [
    row('total', v.total),
    ...items(v.rows).map((r) => `  ${r.date}  ${r.deckLabel}  ${r.mode}  ${r.correct}/${r.total}  ${r.time}`),
  ],
};

export function renderStats(v: Record<string, unknown>): string[] {
  const header = (v.header ?? {}) as { level?: string; handle?: string };
  const title = ['Stats', header.level && `JLPT ${header.level}`, header.handle && `@${header.handle}`].filter(Boolean);
  const report = String(v.report);
  const body = v.status === 'unavailable' ? [`  Coming soon. ${v.reason}`] : (BODY[report]?.(v) ?? []);
  return [`${title.join(' · ')} (${report}, as of ${String(v.asOf).slice(0, 10)})`, ...body];
}
