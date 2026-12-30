import {
  type GateResult,
  isJlptLevel,
  JLPT_LEVELS,
  type JlptLevel,
  parseRef,
  refKey,
  type UnitRef,
  UnknownUnitError,
} from '@japanize/onboarding';
import type { CommandRegistry } from '@japanize/shared';
import { outsideQuiz } from '../../../commands/guards.js';
import type { CliCtx } from '../../../commands/types.js';
import { UsageError } from '../../../shared/lib/quiz.js';

const TRACKS = ['lesson', 'grammar', 'sentences'] as const;

/** Terima `grammar 2`, `grammar:2`, atau `g 2` (alias satu huruf) menjadi UnitRef. */
function parseUnitArgs(args: readonly string[]): UnitRef {
  const text = args.join(' ');
  const alias = (token: string): string => TRACKS.find((t) => t.startsWith(token.toLowerCase())) ?? token;
  // Separator kelas gabungan `[:\s]+` (bukan `\s*[: ]\s*`) supaya tidak ada dua grup quantified
  // yang sama-sama bisa menelan spasi — ambiguitas itu yang bikin regex super-linear di input panjang.
  const match = /^\s*([a-z]+)[:\s]+(\d+)\s*$/i.exec(text);
  try {
    return parseRef(match ? `${alias(match[1])}:${match[2]}` : text);
  } catch (err) {
    if (err instanceof UnknownUnitError) throw new UsageError(`${err.message}. Contoh: /learn grammar 2`);
    throw err;
  }
}

function gateMessage(ref: UnitRef, gate: GateResult): string | null {
  if (gate.verdict === 'ok') return null;
  const key = refKey(ref);
  if (gate.verdict === 'unavailable') return `${key} belum tersedia (segera hadir).`;
  if (gate.verdict === 'blocked') return `${key} masih terkunci: selesaikan unit sebelumnya dulu.`;
  return `${key} belum waktunya (masih ada unit sebelumnya yang belum lulus), tapi tetap bisa dibuka.`;
}

/** Ringkasan level awal untuk log setelah /level. */
function describePlan(ctx: CliCtx): string {
  const plan = ctx.learn.engine.startPlan();
  const base = `Level awal: ${plan.requested}`;
  if (plan.fellBack)
    return `${base} (belum ada konten; dipakai ${plan.effective}, level siap: ${plan.readyLevels.join(', ') || '-'}).`;
  if (plan.skippedLevels.length > 0) return `${base}. Unit ${plan.skippedLevels.join(', ')} ditandai dilewati.`;
  return `${base}.`;
}

export function registerLearnCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'learn',
    options: (_ctx, args) =>
      args.length > 0
        ? []
        : [
            ...TRACKS.map((t) => ({ value: t, summary: `Buka unit ${t}: ${t} <nomor>` })),
            { value: 'reset', summary: 'Reset progres belajar' },
          ],
    aliases: ['next', 'belajar'],
    summary: 'Mulai atau lanjutkan langkah belajar berikutnya (atau langsung ke satu unit)',
    usage: '/learn [lesson|grammar|sentences N | reset [--yes]]',
    group: 'Belajar',
    when: outsideQuiz,
    handler: (ctx, args) => {
      if (args.length === 0) {
        ctx.learn.request({ type: 'next' });
        return;
      }
      if (args[0].toLowerCase() === 'reset') {
        ctx.learn.request({ type: 'reset', confirmed: args.slice(1).some((a) => a === '--yes' || a === '-y') });
        return;
      }
      const ref = parseUnitArgs(args);
      const engine = ctx.learn.engine;
      if (!engine.journey().some((s) => s.ref.track === ref.track && s.ref.number === ref.number)) {
        throw new UsageError(`Unit ${refKey(ref)} tidak ada. Lihat daftar unit dengan /path.`);
      }
      const gate = engine.gate(ref);
      const message = gateMessage(ref, gate);
      if (gate.verdict === 'unavailable' || gate.verdict === 'blocked')
        throw new UsageError(message ?? 'Unit tidak bisa dibuka.');
      if (message) ctx.log(message);
      ctx.learn.request({ type: 'open', ref });
    },
  });

  registry.register({
    name: 'path',
    aliases: ['peta'],
    summary: 'Buka peta belajar (semua unit dan statusnya)',
    group: 'Belajar',
    when: outsideQuiz,
    handler: (ctx) => ctx.learn.request({ type: 'path' }),
  });

  registry.register({
    name: 'welcome',
    aliases: ['pengantar'],
    summary: 'Ulangi pengantar belajar (progres tidak berubah)',
    group: 'Belajar',
    when: outsideQuiz,
    handler: (ctx) => ctx.learn.request({ type: 'welcome' }),
  });

  registry.register({
    name: 'level',
    summary: 'Lihat atau ubah level JLPT awal; unit di bawah level terpilih ditandai dilewati',
    usage: '/level [N5|N4|N3|N2|N1]',
    group: 'Belajar',
    when: outsideQuiz,
    handler: (ctx, args) => {
      const raw = args[0]?.toUpperCase();
      let level: JlptLevel | undefined;
      if (raw !== undefined) {
        if (!isJlptLevel(raw)) throw new UsageError(`Level tidak dikenal: '${args[0]}'. Pilih: ${JLPT_LEVELS.join(', ')}.`);
        level = raw;
        ctx.learn.engine.setStartLevel(level);
      }
      ctx.log(describePlan(ctx));
      ctx.learn.request({ type: 'level', level });
    },
  });
}
