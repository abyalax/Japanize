/**
 * Command registry generik untuk command palette (":" / "/").
 * Port pola dari kosakata/shell/registry.py — UI-agnostic, dipakai oleh apps/cli
 * (dan nanti apps/web, saat fase web digarap).
 */

export type CommandHandler<Ctx> = (ctx: Ctx, args: string[]) => void | Promise<void>;
export type CommandFilter<Ctx> = (ctx: Ctx) => boolean;

export interface CommandSpec<Ctx> {
  name: string;
  handler: CommandHandler<Ctx>;
  summary: string;
  usage?: string;
  aliases?: readonly string[];
  group?: string;
  /** Filter untuk menentukan kapan command ini terlihat di command palette */
  when?: CommandFilter<Ctx>;
}

export interface Command<Ctx> extends Required<Omit<CommandSpec<Ctx>, 'usage' | 'aliases' | 'when'>> {
  usage: string;
  aliases: readonly string[];
  when?: CommandFilter<Ctx>;
}

export class UnknownCommandError extends Error {
  constructor(
    public readonly input: string,
    public readonly hint: string,
  ) {
    super(`Perintah tidak dikenal: ${input}`);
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

export class CommandRegistry<Ctx> {
  private primary = new Map<string, Command<Ctx>>();
  private lookup = new Map<string, Command<Ctx>>();

  register(spec: CommandSpec<Ctx>): void {
    const command: Command<Ctx> = {
      name: spec.name,
      handler: spec.handler,
      summary: spec.summary,
      usage: spec.usage ?? `/${spec.name}`,
      aliases: spec.aliases ?? [],
      group: spec.group ?? 'Sistem',
      when: spec.when,
    };
    for (const name of [command.name, ...command.aliases]) {
      if (this.lookup.has(name)) throw new Error(`Perintah ganda: ${name}`);
      this.lookup.set(name, command);
    }
    this.primary.set(command.name, command);
  }

  get(name: string): Command<Ctx> | undefined {
    return this.lookup.get(name.toLowerCase());
  }

  resolve(name: string): Command<Ctx> {
    const command = this.get(name);
    if (command) return command;
    const close = closestMatch(name.toLowerCase(), [...this.lookup.keys()]);
    const hint = close ? `Maksud kamu /${close}?` : 'Ketik /help untuk daftar perintah.';
    throw new UnknownCommandError(name, hint);
  }

  commands(): Command<Ctx>[] {
    const order = new Map<string, number>(GROUP_ORDER.map((g, i) => [g, i]));
    return [...this.primary.values()].sort((a, b) => {
      const ga = order.get(a.group) ?? 99;
      const gb = order.get(b.group) ?? 99;
      return ga !== gb ? ga - gb : a.name.localeCompare(b.name);
    });
  }

  /** Return commands yang lulus filter berdasarkan context */
  filteredCommands(ctx: Ctx): Command<Ctx>[] {
    return this.commands().filter((cmd) => {
      if (cmd.when === undefined) return true;
      return cmd.when(ctx);
    });
  }

  async dispatch(ctx: Ctx, line: string): Promise<void> {
    const trimmed = line.trim();
    if (!trimmed) return;
    const tokens = tokenize(trimmed.startsWith('/') ? trimmed.slice(1) : trimmed);
    if (tokens.length === 0) return;
    const command = this.resolve(tokens[0]);
    await command.handler(ctx, tokens.slice(1));
  }
}
