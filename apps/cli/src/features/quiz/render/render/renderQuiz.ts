import { DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { fmtNumber } from '../../../../shared/lib/format';
import type { JsonObject } from '../../../../static/types';
import { arr, ICON, list, num, pct, type Row, str } from '.';
import { renderEvents } from './renderEvents';

export function renderQuiz(s: JsonObject): string[] {
  const cfg = s.config as Row;
  const out = [
    `Quiz — ${DIRECTION_LABEL[cfg.direction as keyof typeof DIRECTION_LABEL] ?? str(cfg.direction)} · ${MODE_LABEL[cfg.mode as keyof typeof MODE_LABEL] ?? str(cfg.mode)} · ${num(s.total)} soal [${str(s.status)}]`,
  ];
  const results = arr(s.results);
  const events = arr(s.events);
  for (const q of arr(s.questions)) {
    const n = num(q.position);
    const res = results[n - 1];
    const mark = res ? `${ICON[str(res.verdict)] ?? '?'} ${str(res.verdict).padEnd(7)}` : '· belum   ';
    out.push(
      `  ${String(n).padStart(2)}. ${mark} ${str(q.prompt)}  → ${list(q.shown)}${res && res.given ? `   (jawabanmu: ${str(res.given)}${res.interpreted ? ` → ${str(res.interpreted)}` : ''})` : ''}`,
    );
    if (arr(q.choices).length) out.push(`      pilihan: ${(q.choices as string[]).map((c, i) => `${i + 1}) ${c}`).join('  ')}`);
    out.push(...renderEvents(events.filter((e) => num(e.position) === n)));
  }
  const sum = s.summary as Row | null;
  if (sum) {
    out.push(
      `  Ringkasan: ${num(sum.correct)} benar · ${num(sum.close)} hampir · ${num(sum.wrong)} salah · ${num(sum.skipped)} lewat · akurasi ${pct(sum.accuracy)} · skor ${fmtNumber(num(sum.points))} · streak terbaik ${num(sum.bestStreak)}`,
    );
    if (s.recordedSessionId !== null) out.push(`  Tersimpan sebagai sesi #${num(s.recordedSessionId)}`);
  } else if (s.status === 'preview')
    out.push('  (preview — tidak ada jawaban, tidak ada yang disimpan; beri --answer atau --auto)');
  return out;
}
