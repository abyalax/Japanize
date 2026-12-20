/** Potongan layar belajar (P6.4.1): welcome, panduan data, peta, briefing, hasil, selesai, konfirmasi reset. */
import type {
  BriefingView,
  JlptLevel,
  LevelOption,
  ResultOption,
  ResultView,
  RoadmapView,
  Step,
  UnitRef,
  WelcomeView,
} from '@japanize/onboarding';
import { Box, Text } from 'ink';
import type React from 'react';
import { padTerminal, truncateTerminal } from '../../lib/terminalText.js';
import { PALETTE } from '../../lib/theme.js';
import { hintText, LEVEL_DESCRIPTION, modeName, percent, statusIcon, trackLabel, unitLabel } from './format.js';

export interface MenuItem {
  key: string;
  label: string;
  hint?: string;
  dim?: boolean;
}

const statusColor = (status: Step['status'], isNext: boolean): string | undefined => {
  if (isNext) return PALETTE.accent;
  if (status === 'passed') return PALETTE.ok;
  if (status === 'unavailable' || status === 'skipped') return PALETTE.muted;
  return undefined;
};

export function Title({ title, right }: { title: string; right?: string }): React.JSX.Element {
  return (
    <Box justifyContent="space-between">
      <Text bold color={PALETTE.accent}>
        {title}
      </Text>
      {right && <Text dimColor>{right}</Text>}
    </Box>
  );
}

export function Menu({ items, cursor }: { items: readonly MenuItem[]; cursor: number }): React.JSX.Element {
  const width = Math.max(0, ...items.map((i) => i.label.length)) + 2;
  return (
    <Box flexDirection="column">
      {items.map((item, i) => {
        const selected = i === cursor;
        return (
          <Text key={item.key} dimColor={item.dim && !selected}>
            <Text color={PALETTE.accent}>{selected ? '❯ ' : '  '}</Text>
            <Text bold={selected}>{item.label.padEnd(width)}</Text>
            {item.hint && <Text dimColor>{item.hint}</Text>}
          </Text>
        );
      })}
    </Box>
  );
}

export const Keys = ({ text }: { text: string }): React.JSX.Element => <Text dimColor>{text}</Text>;

// ---- Welcome / pilih level --------------------------------------------------------------------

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

export function Welcome({ view, cursor, items }: { view: WelcomeView; cursor: number; items: MenuItem[] }): React.JSX.Element {
  const { data } = view;
  return (
    <Box flexDirection="column">
      <Title title="japanize 言葉" right="Selamat datang" />
      <Box marginTop={1} flexDirection="column">
        <Text>Belajar bahasa Jepang lewat quiz, langkah demi langkah.</Text>
        <Box marginTop={1} flexDirection="column">
          <Text>Kamu akan melewati 3 jalur, selalu berurutan:</Text>
          <Text>
            {'  '}1 <Text bold>Lesson</Text> <Text dimColor>kosakata per pelajaran (ketik / pilihan / flash)</Text>
          </Text>
          <Text>
            {'  '}2 <Text bold>Grammar</Text> <Text dimColor>pola tata bahasa (susun & terjemahkan)</Text>
          </Text>
          <Text>
            {'  '}3 <Text bold>Sentences</Text> <Text dimColor>latihan kalimat dari pola (ketik kalimat)</Text>
          </Text>
        </Box>
        <Box marginTop={1} flexDirection="column">
          <Text>
            <Text dimColor>Data terdeteksi </Text>
            {data.tracks.map((t) => `${t.units} ${t.label.toLowerCase()}`).join(' · ')}
          </Text>
          <Text dimColor>level siap: {data.readyLevels.length > 0 ? data.readyLevels.join(', ') : '-'}</Text>
        </Box>
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text>Mulai dari level JLPT mana?</Text>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text="↑↓ pilih    Enter lanjut    Esc lewati" />
      </Box>
    </Box>
  );
}

export function StartChoice({
  fallback,
  readyLevels,
  cursor,
  items,
}: {
  fallback?: { requested: JlptLevel; offered: JlptLevel };
  readyLevels: readonly JlptLevel[];
  cursor: number;
  items: MenuItem[];
}): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Title title="japanize 言葉" right="Pilih level" />
      <Box marginTop={1} flexDirection="column">
        {fallback ? (
          <>
            <Text color={PALETTE.warn}>⚠ Konten JLPT {fallback.requested} belum tersedia.</Text>
            <Text dimColor>Level yang siap saat ini: {readyLevels.join(', ') || '-'}.</Text>
          </>
        ) : (
          <Text>Mulai dari level JLPT mana?</Text>
        )}
      </Box>
      <Box marginTop={1}>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text="↑↓ pilih    Enter lanjut    Esc kembali" />
      </Box>
    </Box>
  );
}

export function DataGuide({ title, hint }: { title: string; hint: string }): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Title title={title} />
      <Box marginTop={1} flexDirection="column">
        <Text color={PALETTE.warn}>⚠ Belum ada konten.</Text>
        <Text>
          Set env <Text color={PALETTE.warn}>JAPANIZE_DATA</Text> ke folder berisi kosakata.csv, atau jalankan{' '}
          <Text color={PALETTE.warn}>/data {'<folder>'}</Text>.
        </Text>
        <Text dimColor>Contoh bawaan: data/sample</Text>
      </Box>
      <Box marginTop={1}>
        <Keys text={hint} />
      </Box>
    </Box>
  );
}

// ---- Peta belajar -----------------------------------------------------------------------------

export type RoadmapLine =
  | { kind: 'level'; text: string; right?: string }
  | { kind: 'block'; text: string }
  | { kind: 'row'; step: Step; hint: string; index: number };

/** Ratakan peta menjadi baris tampilan; `index` = urutan baris yang bisa dipilih. */
export function roadmapLines(view: RoadmapView): { lines: RoadmapLine[]; steps: Step[] } {
  const lines: RoadmapLine[] = [];
  const steps: Step[] = [];
  for (const section of view.sections) {
    if (!section.hasUnits) {
      lines.push({ kind: 'level', text: `JLPT ${section.level}`, right: '· segera hadir' });
      continue;
    }
    const tag = section.skipped ? 'dilewati' : section.isStart ? 'level awal' : undefined;
    lines.push({ kind: 'level', text: `JLPT ${section.level}`, right: tag });
    for (const block of section.blocks) {
      lines.push({
        kind: 'block',
        text: block.kind === 'round' ? `Unit ${block.round}` : (block.label ?? trackLabel(block.track ?? '')),
      });
      for (const row of block.rows) {
        lines.push({ kind: 'row', step: row.step, hint: hintText(row.step, row.hint), index: steps.length });
        steps.push(row.step);
      }
    }
  }
  return { lines, steps };
}

export function Roadmap({
  view,
  lines,
  cursor,
  top,
  size,
}: {
  view: RoadmapView;
  lines: RoadmapLine[];
  cursor: number;
  top: number;
  size: number;
}): React.JSX.Element {
  const visible = lines.slice(top, top + size);
  const modeText = view.strategy === 'interleaved' ? 'berurutan per unit' : 'per track';
  return (
    <Box flexDirection="column">
      <Title title="Peta Belajar" right={`mode: ${modeText}   v ganti`} />
      <Box flexDirection="column" marginTop={1}>
        {top > 0 && <Text dimColor> ↑ …</Text>}
        {visible.map((line) => {
          if (line.kind === 'level') {
            return (
              <Text key={`l-${line.text}`} bold color={PALETTE.accent}>
                {` ${line.text}`}
                {line.right && <Text dimColor>{`   ${line.right}`}</Text>}
              </Text>
            );
          }
          if (line.kind === 'block') {
            return (
              <Text key={`b-${top}-${line.text}-${visible.indexOf(line)}`} bold>
                {` ${line.text}`}
              </Text>
            );
          }
          const { step } = line;
          const selected = line.index === cursor;
          const icon = statusIcon(step.isNext ? 'next' : step.status);
          return (
            <Text
              key={`r-${step.ref.track}-${step.ref.number}`}
              color={statusColor(step.status, step.isNext)}
              dimColor={!selected && step.status === 'unavailable'}
            >
              <Text color={PALETTE.accent}>{selected ? ' ❯' : '  '}</Text>
              {` ${icon} ${padTerminal(unitLabel(step.ref), 13)}`}
              <Text bold={selected}>{truncateTerminal(step.unit.title, 26)}</Text>
              <Text dimColor>{line.hint}</Text>
            </Text>
          );
        })}
        {top + size < lines.length && <Text dimColor> ↓ …</Text>}
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>
          {statusIcon('passed')} lulus {statusIcon('next')} berikutnya {statusIcon('available')} tersedia{' '}
          {statusIcon('unavailable')} belum tersedia {statusIcon('skipped')} dilewati
        </Text>
        <Keys text="↑↓ pilih    Enter mulai    v ganti mode    Esc kembali" />
      </Box>
    </Box>
  );
}

// ---- Briefing ---------------------------------------------------------------------------------

export function Briefing({
  view,
  cursor,
  items,
  levelText,
}: {
  view: BriefingView;
  cursor: number;
  items: MenuItem[];
  levelText: string;
}): React.JSX.Element {
  const { step } = view;
  const row = (label: string, value: string) => (
    <Text>
      {'  '}
      <Text dimColor>{label.padEnd(10)}</Text>
      {value}
    </Text>
  );
  return (
    <Box flexDirection="column">
      <Title title={`${unitLabel(step.ref)} · ${step.unit.title}`} right={levelText} />
      <Box marginTop={1} flexDirection="column">
        {row(
          'Isi',
          `${step.unit.itemCount} ${step.ref.track === 'grammar' ? 'contoh kalimat' : step.ref.track === 'sentences' ? 'pola' : 'kata'}`,
        )}
        {row('Mode', modeName(view.mode))}
        {row('Target', `lulus bila akurasi ≥ ${percent(view.passAccuracy)} dari ${view.questions} soal`)}
        {row('Estimasi', `±${view.estMinutes} menit`)}
      </Box>
      {view.gate.verdict !== 'ok' && (
        <Box marginTop={1}>
          <Text color={view.canStart ? PALETTE.warn : PALETTE.err}>
            {view.gate.verdict === 'unavailable'
              ? '⚠ Unit ini belum tersedia (segera hadir).'
              : view.gate.verdict === 'blocked'
                ? '⚠ Terkunci: selesaikan unit sebelumnya dulu.'
                : '⚠ Belum waktunya: masih ada unit sebelumnya yang belum lulus. Tetap boleh dimulai.'}
          </Text>
        </Box>
      )}
      <Box marginTop={1}>
        <Text>
          {'  '}
          <Text dimColor>Tips </Text>
          <Text dimColor>jawaban Jepang boleh romaji · ? hint · /skip lewati · /stop selesai</Text>
        </Text>
      </Box>
      <Box marginTop={1}>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text="↑↓ pilih    Enter pilih    Esc kembali ke peta" />
      </Box>
    </Box>
  );
}

// ---- Hasil ------------------------------------------------------------------------------------

const OUTCOME_LABEL = { passed: 'LULUS', failed: 'BELUM LULUS', incomplete: 'BELUM SELESAI' } as const;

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

export function Result({ view, cursor, items }: { view: ResultView; cursor: number; items: MenuItem[] }): React.JSX.Element {
  const label = unitLabel(view.ref);
  const color = view.outcome === 'passed' ? PALETTE.ok : view.outcome === 'failed' ? PALETTE.err : PALETTE.warn;
  const title =
    view.outcome === 'passed'
      ? `${label} selesai ✓`
      : view.outcome === 'failed'
        ? `${label} · percobaan ${view.attempt}`
        : `${label} · sesi dihentikan`;
  return (
    <Box flexDirection="column">
      <Box justifyContent="space-between">
        <Text bold>{title}</Text>
        <Text bold color={color}>
          {OUTCOME_LABEL[view.outcome]}
        </Text>
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text>
          {'  '}Skor {view.correct}/{view.total} · akurasi {percent(view.accuracy)}
          {view.outcome === 'passed' ? '' : ` · target ≥ ${percent(view.targetAccuracy)}`}
          {view.bestStreak !== undefined ? ` · streak terbaik ${view.bestStreak}` : ''}
        </Text>
        {view.outcome === 'incomplete' && (
          <Text color={PALETTE.warn}>
            {'  '}Sesi dihentikan sebelum semua soal terjawab, jadi tidak dihitung sebagai percobaan.
          </Text>
        )}
      </Box>
      {view.weak.length > 0 && (
        <Box marginTop={1}>
          <Text>
            {'  '}
            <Text dimColor>{view.outcome === 'passed' ? 'Perlu diulang   ' : 'Kata lemah   '}</Text>
            {view.weak.map((w, i) => (
              <Text key={w.label}>
                {i > 0 ? ' · ' : ''}
                <Text color={PALETTE.japanese}>{w.label}</Text>
                {w.gloss ? <Text dimColor>{`  (${w.gloss})`}</Text> : null}
              </Text>
            ))}
          </Text>
        </Box>
      )}
      {view.outcome === 'passed' && view.next && (
        <Box marginTop={1}>
          <Text>
            {'  '}
            <Text dimColor>Berikutnya </Text>
            {statusIcon('next')} {unitLabel(view.next.ref)} · {view.next.unit.title}
          </Text>
        </Box>
      )}
      <Box marginTop={1}>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text="↑↓ pilih    Enter pilih    Esc ke peta" />
      </Box>
    </Box>
  );
}

export function Completed(): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Title title="Semua unit siap sudah lulus" />
      <Box marginTop={1} flexDirection="column">
        <Text color={PALETTE.ok}>Hebat! Tidak ada lagi langkah berikutnya untuk konten yang tersedia saat ini.</Text>
        <Text dimColor>Konten baru akan muncul otomatis di peta. Ulangi unit mana pun lewat /path.</Text>
      </Box>
      <Box marginTop={1}>
        <Keys text="Enter / Esc ke peta" />
      </Box>
    </Box>
  );
}

export function ConfirmReset(): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Title title="Reset progres belajar" />
      <Box marginTop={1} flexDirection="column">
        <Text color={PALETTE.warn}>⚠ Semua progres unit dan level awal akan dihapus. Statistik kata dan grammar tetap aman.</Text>
        <Text>
          Lanjutkan? <Text color={PALETTE.warn}>y</Text> ya · <Text color={PALETTE.warn}>n</Text> batal
        </Text>
      </Box>
    </Box>
  );
}

export type { UnitRef };
