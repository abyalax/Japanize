/**
 * TODO(Phase 2 — Learning Engine: "Kana recognition"):
 * Port dari kosakata/core/kana.py — canon_ja() (normalisasi hiragana/katakana)
 * dan romaji_to_kana() (konversi romaji -> kana, mis. "sensei" -> "せんせい",
 * "konpyuutaa" -> "コンピューター") supaya pengguna boleh menjawab soal Jepang
 * memakai romaji.
 *
 * Belum diimplementasi — placeholder agar import dari packages/core/src/index.ts
 * tidak pecah, dan agar Phase 2 tinggal mengisi fungsi di bawah ini.
 */

export function canonJa(_text: string, _opts?: { romaji?: boolean }): string {
  throw new Error("kana.canonJa belum diimplementasi — lihat TODO Phase 2 di file ini.");
}

export function romajiToKana(_text: string): string {
  throw new Error("kana.romajiToKana belum diimplementasi — lihat TODO Phase 2 di file ini.");
}
