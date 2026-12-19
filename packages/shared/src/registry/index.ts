/**
 * Command registry generik untuk command PALETTE. (":" / "/").
 * Port pola dari kosakata/shell/registry.py — UI-agnostic, dipakai oleh apps/cli
 * (dan nanti apps/web, saat fase web digarap).
 *
 * Perintah disusun sebagai pohon: sebuah perintah boleh punya `subcommands` (bersarang
 * sampai kedalaman berapa pun). Node tanpa `handler` adalah grup pengelompok — hanya
 * bisa dijalankan lewat subperintahnya. Semua pencarian (dispatch, /help, saran PALETTE.)
 * melewati satu resolver yang sama, jadi tidak ada logika pencarian ganda per level.
 */

export type CommandHandler<Ctx> = (ctx: Ctx, args: string[]) => void | Promise<void>;
export type CommandFilter<Ctx> = (ctx: Ctx) => boolean;

export interface CommandSpec<Ctx> {
  name: string;
  /** Tanpa handler = grup pengelompok; hanya `subcommands` yang bisa dijalankan. */
  handler?: CommandHandler<Ctx>;
  summary: string;
  usage?: string;
  aliases?: readonly string[];
  /** Default: grup induk (atau 'Sistem' untuk perintah teratas). */
  group?: string;
  /** Filter untuk menentukan kapan command ini terlihat di command PALETTE. */
  when?: CommandFilter<Ctx>;
  subcommands?: readonly CommandSpec<Ctx>[];
}

export interface Command<Ctx> {
  name: string;
  aliases: readonly string[];
  summary: string;
  usage: string;
  group: string;
  handler?: CommandHandler<Ctx>;
  when?: CommandFilter<Ctx>;
  /** Jalur dari akar, mis. ['set', 'dataDir'] */
  path: readonly string[];
  /** Induk langsung; null untuk perintah teratas */
  parent: Command<Ctx> | null;
  /** Subperintah dalam urutan pendaftaran */
  subcommands: Command<Ctx>[];
}

/** Perintah tidak ditemukan (atau tidak dikenal di dalam sebuah grup). */
export class UnknownCommandError extends Error {
  constructor(
    public readonly input: string,
    public readonly hint: string,
  ) {
    super(`Perintah tidak dikenal: ${input}`);
  }
}

/** Grup dipanggil tanpa subperintah yang valid. */
export class CommandUsageError extends Error {
  constructor(
    public readonly usage: string,
    /** nama subperintah yang valid untuk grup ini (kosong bila tidak diketahui) */
    public readonly subcommands: readonly string[] = [],
  ) {
    super(`Pemakaian: ${usage}`);
  }
}

/** Tokenize sederhana: pisah oleh spasi, hormati kutip "..." / '...'. */
export function tokenize(line: string): string[] {
  const tokens: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while (true) {
    m = re.exec(line);
    if (m === null) break;
    tokens.push(m[1] ?? m[2] ?? m[3]);
  }
  return tokens;
}

function closestMatch(name: string, candidates: string[]): string | null {
  // Levenshtein sederhana untuk saran "maksud kamu ...?"
  const dist = (a: string, b: string): number => {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return dp[a.length][b.length];
  };
  let best: string | null = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const score = dist(name, c);
    if (score < bestScore && score <= Math.max(2, Math.floor(c.length * 0.4))) {
      best = c;
      bestScore = score;
    }
  }
  return best;
}

export const GROUP_ORDER = ['Quiz', 'Grammar', 'Pengaturan', 'Data', 'Backup', 'Statistik', 'Sistem'] as const;

/** Cocok bila `input` ada di nama, alias, atau ringkasan (case-insensitive). */
function matchesText<Ctx>(cmd: Command<Ctx>, input: string): boolean {
  return (
    cmd.name.toLowerCase().includes(input) ||
    cmd.aliases.some((alias) => alias.toLowerCase().includes(input)) ||
    cmd.summary.toLowerCase().includes(input)
  );
}

export class CommandRegistry<Ctx> {
  private roots: Command<Ctx>[] = [];
  /** Indeks nama & alias per level. Kunci `null` = level teratas; nilai = nama/alias (huruf kecil) -> perintah. */
  private scopes = new Map<Command<Ctx> | null, Map<string, Command<Ctx>>>([[null, new Map()]]);

  /** Daftarkan perintah beserta seluruh subperintahnya. */
  register(spec: CommandSpec<Ctx>): Command<Ctx> {
    return this.build(spec, null);
  }

  private build(spec: CommandSpec<Ctx>, parent: Command<Ctx> | null): Command<Ctx> {
    const path = parent ? [...parent.path, spec.name] : [spec.name];
    const subSpecs = spec.subcommands ?? [];
    const defaultUsage =
      spec.handler === undefined && subSpecs.length > 0
        ? `/${path.join(' ')} <${subSpecs.map((s) => s.name).join('|')}>`
        : `/${path.join(' ')}`;

    const command: Command<Ctx> = {
      name: spec.name,
      handler: spec.handler,
      summary: spec.summary,
      usage: spec.usage ?? defaultUsage,
      aliases: spec.aliases ?? [],
      group: spec.group ?? parent?.group ?? 'Sistem',
      when: spec.when,
      path,
      parent,
      subcommands: [],
    };

    const scope = this.scope(parent);
    for (const name of [command.name, ...command.aliases]) {
      const key = name.toLowerCase();
      if (scope.has(key)) {
        const where = parent ? ` di /${parent.path.join(' ')}` : '';
        throw new Error(`Perintah ganda: ${name}${where}`);
      }
      scope.set(key, command);
    }

    if (parent) parent.subcommands.push(command);
    else this.roots.push(command);

    for (const sub of subSpecs) this.build(sub, command);
    return command;
  }

  private scope(parent: Command<Ctx> | null): Map<string, Command<Ctx>> {
    let scope = this.scopes.get(parent);
    if (!scope) {
      scope = new Map();
      this.scopes.set(parent, scope);
    }
    return scope;
  }

  private child(parent: Command<Ctx> | null, token: string): Command<Ctx> | undefined {
    return this.scope(parent).get(token.toLowerCase());
  }

  /** Cari perintah berdasarkan jalurnya, mis. get(['set', 'dataDir']). */
  get(path: readonly string[]): Command<Ctx> | undefined {
    let node: Command<Ctx> | null = null;
    for (const token of path) {
      node = this.child(node, token) ?? null;
      if (node === null) return undefined;
    }
    return node ?? undefined;
  }

  /**
   * Tentukan perintah yang dijalankan untuk sebuah baris token.
   * Turun setinggi mungkin lewat subperintah; sisa token menjadi argumen.
   * Melempar bila akar tidak dikenal, atau bila grup tanpa handler tidak diberi subperintah yang valid.
   */
  resolve(tokens: readonly string[]): { command: Command<Ctx>; args: string[] } {
    let node: Command<Ctx> | null = null;
    let i = 0;
    for (; i < tokens.length; i++) {
      const next = this.child(node, tokens[i]);
      if (!next) break;
      node = next;
    }

    if (node === null) {
      const input = tokens[0] ?? '';
      throw new UnknownCommandError(input, this.hint(null, input));
    }

    const args = tokens.slice(i);
    if (node.handler === undefined) {
      if (args.length > 0) throw new UnknownCommandError(args[0], this.hint(node, args[0]));
      throw new CommandUsageError(
        node.usage,
        node.subcommands.map((sub) => sub.name),
      );
    }
    return { command: node, args };
  }

  private hint(scope: Command<Ctx> | null, input: string): string {
    const base = scope ? `/${scope.path.join(' ')}` : '/';
    const close = closestMatch(input.toLowerCase(), [...this.scope(scope).keys()]);
    if (close) return `Maksud kamu ${base}${base.endsWith('/') ? '' : ' '}${close}?`;
    return scope ? `Ketik /help ${scope.path.join(' ')} untuk daftar.` : 'Ketik /help untuk daftar perintah.';
  }

  /** Perintah teratas, diurutkan per grup lalu nama. */
  commands(): Command<Ctx>[] {
    const order = new Map<string, number>(GROUP_ORDER.map((g, i) => [g, i]));
    return [...this.roots].sort((a, b) => {
      const ga = order.get(a.group) ?? 99;
      const gb = order.get(b.group) ?? 99;
      return ga !== gb ? ga - gb : a.name.localeCompare(b.name);
    });
  }

  /** Semua perintah (termasuk subperintah) dalam urutan tampil: induk, lalu anak-anaknya. */
  all(): Command<Ctx>[] {
    const out: Command<Ctx>[] = [];
    const walk = (nodes: readonly Command<Ctx>[]) => {
      for (const node of nodes) {
        out.push(node);
        walk(node.subcommands);
      }
    };
    walk(this.commands());
    return out;
  }

  /** Perintah teratas yang lulus filter berdasarkan context */
  filteredCommands(ctx: Ctx): Command<Ctx>[] {
    return this.commands().filter((cmd) => this.isVisible(cmd, ctx));
  }

  /** Terlihat bila perintah dan seluruh induknya lulus filter `when`. */
  isVisible(cmd: Command<Ctx>, ctx: Ctx): boolean {
    for (let node: Command<Ctx> | null = cmd; node; node = node.parent) {
      if (node.when !== undefined && !node.when(ctx)) return false;
    }
    return true;
  }

  /**
   * Saran untuk command PALETTE. dari teks yang sedang diketik (tanpa "/" di depan).
   * - Tanpa spasi: perintah teratas yang cocok.
   * - Dengan spasi: subperintah dari jalur sebelum spasi terakhir, disaring dengan kata terakhir.
   */
  suggest(ctx: Ctx, input: string): Command<Ctx>[] {
    const text = input.replace(/^[/:]/, '').trimStart().toLowerCase();
    const parts = text.split(/\s+/);
    const last = parts[parts.length - 1];

    if (parts.length === 1) {
      const pool = this.commands().filter((cmd) => this.isVisible(cmd, ctx));
      return last ? pool.filter((cmd) => matchesText(cmd, last)) : pool;
    }

    const parent = this.get(parts.slice(0, -1));
    if (!parent || !this.isVisible(parent, ctx)) return [];
    return parent.subcommands.filter((cmd) => this.isVisible(cmd, ctx) && (last === '' || matchesText(cmd, last)));
  }

  async dispatch(ctx: Ctx, line: string): Promise<void> {
    const trimmed = line.trim();
    if (!trimmed) return;
    const tokens = tokenize(trimmed.startsWith('/') ? trimmed.slice(1) : trimmed);
    if (tokens.length === 0) return;
    const { command, args } = this.resolve(tokens);
    await command.handler?.(ctx, args);
  }
}
