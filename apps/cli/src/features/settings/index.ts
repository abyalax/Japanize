import { existsSync } from 'node:fs';
import { getSettingValue, loadSettings, saveSettings, setSettingValue } from '@japanize/database';
import {
  type CommandRegistry,
  type CommandSpec,
  DIRECTION_LABEL,
  type Direction,
  deckSize,
  LOCALE_LABEL,
  type Locale,
  lessonNumbers,
  MODE_LABEL,
  type Mode,
  normalizeDirection,
  normalizeLocale,
  normalizeMode,
  parseLessons,
  type Settings,
  type Theme,
} from '@japanize/shared';
import { outsideQuiz } from '../../commands/guards.js';
import { parseLessonNumber } from '../../commands/helpers.js';
import type { CliCtx } from '../../commands/types.js';
import { UsageError } from '../../shared/lib/quiz.js';

type SettingKey = keyof Settings;

interface SettingSpec {
  key: SettingKey;
  /** nama tampilan di pesan, mis. "Arah" */
  label: string;
  summary: string;
  /** pilihan nilai tetap; tiap pilihan jadi subperintah (autocomplete di palette) */
  options?: readonly string[];
  /** teks nilai -> nilai tersimpan; melempar bila tidak valid */
  parse: (raw: string, ctx: CliCtx) => Settings[SettingKey];
  /** nilai tersimpan -> teks yang ditampilkan ke pengguna */
  describe: (value: Settings[SettingKey]) => string;
  /** dijalankan setelah nilai tersimpan (mis. muat ulang deck) */
  after?: (ctx: CliCtx, value: Settings[SettingKey]) => void;
}

interface SettingCommandOptions {
  values?: CommandSpec<CliCtx>['options'];
  name?: string;
  aliases?: readonly string[];
  summary?: string;
  usage?: string;
  group?: string;
  when?: CommandSpec<CliCtx>['when'];
  /** tampilan tanpa argumen; bawaannya menampilkan nilai saat ini */
  show?: (ctx: CliCtx, spec: SettingSpec) => void;
}

const boolSetting = (key: SettingKey, label: string): SettingSpec => ({
  key,
  label,
  summary: `${label} (on/off)`,
  parse: (raw) => ['true', '1', 'on'].includes(raw.trim().toLowerCase()),
  describe: (value) => (value ? 'aktif' : 'nonaktif'),
});

const SETTINGS: Record<SettingKey, SettingSpec> = {
  dataDir: {
    key: 'dataDir',
    label: 'Folder data',
    summary: 'Folder data kosakata',
    parse: (raw) => {
      if (!existsSync(raw)) throw new UsageError(`Folder tidak ditemukan: ${raw}`);
      return raw;
    },
    describe: (value) => (value ? String(value) : '(default)'),
    after: (ctx, value) => ctx.reloadDeck(typeof value === 'string' && value ? value : undefined),
  },
  direction: {
    key: 'direction',
    label: 'Arah',
    summary: 'Arah quiz default (meaning-ja, ja-meaning, mixed)',
    parse: (raw) => normalizeDirection(raw),
    describe: (value) => DIRECTION_LABEL[value as Direction],
  },
  lessons: {
    key: 'lessons',
    label: 'Pelajaran aktif',
    summary: 'Pelajaran aktif: all atau daftar seperti 1-3,5',
    parse: (raw, ctx) => {
      const available = ctx.app.deck ? lessonNumbers(ctx.app.deck) : [];
      const parsed = parseLessons(raw, available);
      return parsed === null ? 'all' : parsed.join(',');
    },
    describe: (value) => String(value),
  },
  mode: {
    key: 'mode',
    label: 'Mode',
    summary: 'Mode quiz default (type, choice, flash)',
    parse: (raw) => normalizeMode(raw),
    describe: (value) => MODE_LABEL[value as Mode],
  },
  count: {
    key: 'count',
    label: 'Jumlah soal',
    summary: 'Jumlah soal default (0 = semua)',
    parse: (raw) => {
      const text = raw.trim().toLowerCase();
      return text === 'all' || text === 'semua' ? 0 : parseLessonNumber(raw);
    },
    describe: (value) => (value === 0 ? 'semua' : String(value)),
  },
  shuffle: boolSetting('shuffle', 'Acak soal'),
  typo: boolSetting('typo', 'Toleransi typo'),
  hints: boolSetting('hints', 'Hint'),
  strict: boolSetting('strict', 'Mode ketat'),
  choices: {
    key: 'choices',
    label: 'Jumlah pilihan',
    summary: 'Jumlah pilihan ganda',
    parse: (raw) => parseLessonNumber(raw),
    describe: (value) => String(value),
  },
  timer: boolSetting('timer', 'Timer'),
  sound: boolSetting('sound', 'Efek suara'),
  audio: boolSetting('audio', 'Audio pelafalan'),
  hideRomaji: boolSetting('hideRomaji', 'Sembunyikan romaji'),
  locale: {
    key: 'locale',
    label: 'Bahasa',
    summary: 'Bahasa antarmuka (id, en)',
    parse: (raw) => normalizeLocale(raw),
    options: ['id', 'en'],
    describe: (value) => LOCALE_LABEL[value as Locale],
    // muat ulang agar layar yang sedang tampil langsung memakai bahasa baru
    after: (ctx) => ctx.reloadDeck(),
  },
  theme: {
    key: 'theme',
    label: 'Tema TUI',
    summary: 'Tema TUI (default, colorize, agentic)',
    parse: (raw) => {
      const theme = raw.trim().toLowerCase();
      if (!['default', 'colorize', 'agentic'].includes(theme)) {
        throw new UsageError(`Tema tidak valid: ${raw}. Pilihan: default, colorize, agentic`);
      }
      return theme as Theme;
    },
    options: ['default', 'colorize', 'agentic'],
    describe: (value) => String(value),
    after: (ctx, value) => {
      ctx.setTheme(value as Theme);
    },
  },
};

const SETTING_KEYS = Object.keys(SETTINGS) as SettingKey[];

/** Satu-satunya tempat yang menulis pengaturan: muat, ubah satu kunci, simpan, lalu catat perubahan. */
function changeSetting(ctx: CliCtx, spec: SettingSpec, value: Settings[SettingKey]): void {
  const db = ctx.app.db;
  const settings = loadSettings(db);
  const before = settings[spec.key];
  saveSettings(db, { ...settings, [spec.key]: value } as Settings);
  ctx.log(`${spec.label} diubah: ${spec.describe(before)} → ${spec.describe(value)}`);
  spec.after?.(ctx, value);
}

/** Perintah yang menampilkan atau mengubah satu pengaturan. Dipakai /set <kunci> dan alias top-level. */
function settingCommand(spec: SettingSpec, opts: SettingCommandOptions = {}): CommandSpec<CliCtx> {
  return {
    name: opts.name ?? spec.key,
    aliases: opts.aliases,
    summary: opts.summary ?? spec.summary,
    usage: opts.usage,
    group: opts.group ?? 'Pengaturan',
    when: opts.when,
    options: opts.values,
    handler: (ctx, args) => {
      if (args.length === 0) {
        if (opts.show) return opts.show(ctx, spec);
        ctx.log(`${spec.label} saat ini: ${spec.describe(loadSettings(ctx.app.db)[spec.key])}`);
        return;
      }
      changeSetting(ctx, spec, spec.parse(args.join(' '), ctx));
    },
    // Node ini tetap punya handler (`/set theme` menampilkan nilai); subperintah hanya menambah saran.
    subcommands: spec.options?.map((value) => ({
      name: value,
      summary: `${spec.label} = ${value}`,
      usage: `/set ${spec.key} ${value}`,
      handler: (ctx: CliCtx) => changeSetting(ctx, spec, spec.parse(value, ctx)),
    })),
  };
}

/** Identitas header dashboard (profile.name / profile.handle), di luar tipe Settings. */
function profileCommand(field: 'name' | 'handle', summary: string): CommandSpec<CliCtx> {
  return {
    name: field,
    summary,
    usage: `/set ${field} <teks>`,
    handler: (ctx, args) => {
      const key = `profile.${field}` as const;
      const raw = args.join(' ').trim();
      const value = field === 'handle' ? raw.replace(/^@+/, '') : raw;
      if (value) setSettingValue(ctx.app.db, key, value);
      ctx.log(value ? `${summary} disimpan: ${value}` : `${summary}: ${getSettingValue(ctx.app.db, key) || '(belum diisi)'}`);
    },
  };
}

export function registerSettingsCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'set',
    summary: `Set pengaturan: ${SETTING_KEYS.join(', ')}`,
    usage: '/set <kunci> <nilai>',
    group: 'Pengaturan',
    when: outsideQuiz,
    subcommands: [
      ...SETTING_KEYS.map((key) =>
        settingCommand(SETTINGS[key], { summary: SETTINGS[key].summary, usage: `/set ${key} <nilai>` }),
      ),
      profileCommand('name', 'Nama tampilan di dashboard'),
      profileCommand('handle', 'Handle di dashboard'),
    ],
  });

  registry.register(
    settingCommand(SETTINGS.direction, {
      name: 'direction',
      usage: '/direction [meaning-ja|ja-meaning|mixed]',
      summary: 'Set arah terjemahan default',
      when: outsideQuiz,
    }),
  );

  registry.register(
    settingCommand(SETTINGS.mode, {
      name: 'mode',
      usage: '/mode [type|choice|flash]',
      summary: 'Set mode quiz default',
      when: outsideQuiz,
    }),
  );

  registry.register(
    settingCommand(SETTINGS.count, {
      name: 'count',
      usage: '/count [N|all]',
      summary: 'Set jumlah soal default (0 = semua)',
      when: outsideQuiz,
    }),
  );

  registry.register(
    settingCommand(SETTINGS.dataDir, {
      name: 'data',
      usage: '/data [folder]',
      summary: 'Tampilkan atau set folder data kosakata',
      group: 'Data',
      when: outsideQuiz,
      show: (ctx) => {
        const dir = ctx.app.dataDir;
        ctx.log(dir ? `Folder data: ${dir}` : 'Belum ada folder data. Set env JAPANIZE_DATA atau gunakan /data <folder>.');
      },
    }),
  );

  registry.register(
    settingCommand(SETTINGS.lessons, {
      name: 'lessons',
      values: (ctx: CliCtx, args: readonly string[]) =>
        args.length > 0
          ? []
          : [
              { value: 'all', summary: 'Semua pelajaran' },
              ...(ctx.app.deck ? lessonNumbers(ctx.app.deck) : []).map((n) => ({ value: String(n), summary: `Pelajaran ${n}` })),
            ],
      usage: '/lessons [spec]',
      summary: 'Lihat atau set pelajaran aktif',
      group: 'Data',
      when: outsideQuiz,
      show: (ctx) => {
        const deck = ctx.app.deck;
        if (!deck) {
          ctx.log('Deck belum termuat. Cek /data.');
          return;
        }
        const numbers = lessonNumbers(deck);
        ctx.log(`${numbers.length} pelajaran, ${deckSize(deck)} kata total: ${numbers.join(', ')}`);
      },
    }),
  );

  registry.register({
    name: 'switch',
    summary: 'Balik arah quiz (meaning-ja ⇄ ja-meaning)',
    group: 'Pengaturan',
    when: outsideQuiz,
    handler: (ctx) => {
      const current = loadSettings(ctx.app.db).direction;
      changeSetting(ctx, SETTINGS.direction, current === 'meaning-ja' ? 'ja-meaning' : 'meaning-ja');
    },
  });

  registry.register(
    settingCommand(SETTINGS.locale, {
      name: 'locale',
      usage: '/locale [id|en]',
      summary: 'Set bahasa antarmuka',
      when: outsideQuiz,
    }),
  );
}
