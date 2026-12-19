/**
 * Jam runtime. Tanpa --now, jam = waktu nyata. Dengan --now, jam dibekukan pada waktu itu sehingga
 * hasil (jadwal SRS, timestamp, durasi) deterministik. Waktu relatif (+2d) dihitung dari `base`:
 * waktu absolut dari --now bila ada, selain itu waktu nyata saat runtime dibuat.
 */
const REL = /^([+-])(\d+)([dhms])$/;
const UNIT_MS: Record<string, number> = { d: 86_400_000, h: 3_600_000, m: 60_000, s: 1000 };

export function parseAbsolute(spec: string): Date | null {
  if (REL.test(spec.trim())) return null;
  const t = Date.parse(spec);
  return Number.isNaN(t) ? null : new Date(t);
}

export class RuntimeClock {
  private base: Date;
  private frozen: Date | null = null;

  constructor(spec?: string) {
    this.base = new Date();
    if (spec) {
      const abs = parseAbsolute(spec);
      if (abs) this.base = abs;
      this.set(spec);
    }
  }

  set(spec: string): void {
    const text = spec.trim();
    const rel = REL.exec(text);
    if (rel) {
      const sign = rel[1] === '-' ? -1 : 1;
      this.frozen = new Date(this.base.getTime() + sign * Number(rel[2]) * UNIT_MS[rel[3]]);
      return;
    }
    const abs = parseAbsolute(text);
    if (!abs) {
      throw new Error(`Waktu tidak valid: '${spec}'. Pakai ISO (2026-12-18T10:00:00Z) atau relatif (+2d, +3h, -1d).`);
    }
    this.frozen = abs;
  }

  get isFrozen(): boolean {
    return this.frozen !== null;
  }

  readonly now = (): Date => (this.frozen ? new Date(this.frozen) : new Date());
}
