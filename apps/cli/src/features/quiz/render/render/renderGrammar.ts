import type { JsonObject } from '../../../../static/types';
import { arr, ICON, list, num, type Row, str } from '.';
import { renderEvents } from './renderEvents';

export function renderGrammar(s: JsonObject): string[] {
  const title = s.kind === 'build' ? 'Susun kalimat' : `Terjemahan ${str(s.direction)}`;
  const out = [`${title} — ${num(s.total)} soal [${str(s.status)}]`];
  for (const it of arr(s.items)) {
    const g = it.grade as Row | null;
    const mark = g ? `${ICON[str(g.verdict)] ?? '?'} ${str(g.verdict)}` : '· belum';
    out.push(`  ${String(it.position).padStart(2)}. ${mark}  ${str(it.prompt)}`);
    if (it.pieces)
      out.push(
        `      potongan: ${arr(it.pieces)
          .map((p) => `[${str(p.n)}] ${str(p.text)}`)
          .join('  ')}`,
      );
    if (g) {
      if (it.kind !== 'translate' && Array.isArray(it.arrangement))
        out.push(`      susunanmu: ${(it.arrangement as string[]).join(' ')}`);
      if (it.given !== undefined) out.push(`      jawabanmu: ${str(it.given) || '(kosong)'}`);
      out.push(`      kunci: ${str(g.expected)}  — ${str(g.message)}`);
    } else if (it.expected) out.push(`      kunci: ${str(it.expected)}`);
    else if (it.accepted) out.push(`      kunci: ${list(it.accepted)}`);
    out.push(...renderEvents(arr(it.events)));
  }
  const sum = s.summary as Row;
  if (num(sum.total) > 0)
    out.push(
      `  Ringkasan: ${num(sum.correct)}/${num(sum.total)} benar · ${num(sum.close)} hampir · ${num(sum.wrong)} salah · ${num(sum.skipped)} lewat · akurasi ${num(sum.accuracy)}%`,
    );
  else if (s.status === 'preview')
    out.push('  (preview — tidak ada jawaban, tidak ada yang disimpan; beri --answer atau --auto)');
  return out;
}
