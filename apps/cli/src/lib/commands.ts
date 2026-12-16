/**
 * Daftar perintah command palette untuk Phase 1 (Core CLI).
 * Pola dari @japanize/shared CommandRegistry, analog kosakata/shell/commands/*.py.
 *
 * Perintah Quiz/Pengaturan/Statistik baru masuk di Phase 2-4 — di sini didaftarkan
 * sebagai stub supaya daftar /help sudah lengkap dan konsisten dengan docs/todo/TODO.md.
 */
import { CommandRegistry } from "@japanize/shared";
import { lessonNumbers, deckSize } from "@japanize/shared";
import type { AppContext } from "./db.js";

export type Screen = "dashboard" | "help";

export interface CliCtx {
  app: AppContext;
  log: (message: string) => void;
  setScreen: (screen: Screen) => void;
  exit: () => void;
}

export const registry = new CommandRegistry<CliCtx>();

registry.register({
  name: "help",
  summary: "Tampilkan daftar perintah",
  group: "Sistem",
  aliases: ["?"],
  handler: (ctx) => ctx.setScreen("help"),
});

registry.register({
  name: "data",
  summary: "Tampilkan folder data kosakata yang sedang dipakai",
  usage: "/data",
  group: "Data",
  handler: (ctx) => {
    const dir = ctx.app.dataDir;
    ctx.log(dir ? `Folder data: ${dir}` : "Belum ada folder data. Set env JAPANIZE_DATA.");
  },
});

registry.register({
  name: "lessons",
  summary: "Lihat daftar pelajaran yang termuat",
  usage: "/lessons",
  group: "Data",
  handler: (ctx) => {
    // deck dimuat di App.tsx lewat useVocabulary dan disimpan di ctx.app — lihat App.tsx
    const deck = (ctx.app as any).deck;
    if (!deck) {
      ctx.log("Deck belum termuat. Cek /data.");
      return;
    }
    const numbers = lessonNumbers(deck);
    ctx.log(`${numbers.length} pelajaran, ${deckSize(deck)} kata total: ${numbers.join(", ")}`);
  },
});

registry.register({
  name: "quiz",
  summary: "Mulai quiz (belum tersedia — Phase 2)",
  group: "Quiz",
  handler: (ctx) => ctx.log("/quiz belum tersedia — lihat docs/todo/TODO.md Phase 2."),
});

registry.register({
  name: "stats",
  summary: "Lihat statistik (belum tersedia — Phase 2)",
  group: "Statistik",
  handler: (ctx) => ctx.log("/stats belum tersedia — lihat docs/todo/TODO.md Phase 2."),
});

registry.register({
  name: "set",
  summary: "Ubah pengaturan (belum tersedia — Phase 2)",
  usage: "/set <kunci> <nilai>",
  group: "Pengaturan",
  handler: (ctx) => ctx.log("/set belum tersedia — lihat docs/todo/TODO.md Phase 2."),
});

registry.register({
  name: "clear",
  summary: "Bersihkan log layar",
  group: "Sistem",
  handler: (ctx) => ctx.setScreen("dashboard"),
});

registry.register({
  name: "exit",
  summary: "Keluar dari japanize",
  group: "Sistem",
  aliases: ["quit", "q"],
  handler: (ctx) => ctx.exit(),
});
