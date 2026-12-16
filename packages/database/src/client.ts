import DatabaseCtor from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { migrate } from "./schema/index.js";

export type DB = InstanceType<typeof DatabaseCtor>;

/** Buka (atau buat) database SQLite di `path` dan jalankan migrasi. */
export function openDatabase(path: string): DB {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseCtor(path);
  migrate(db);
  return db;
}
