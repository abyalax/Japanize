/**
 * Konstanta layout bersama. Dipakai App (menyusun area layar) dan CookedTextInput
 * (menghitung baris kursor IME), supaya posisi input selalu bisa diprediksi dari ukuran terminal.
 *
 * Susunan dari bawah: StatusBar (3 baris, border round) lalu slot log (2 baris, selalu dipesan
 * di layar selain dashboard/quiz). Jadi baris terakhir area layar = rows - STATUS_BAR_LINES - LOG_SLOT_LINES.
 */
export const STATUS_BAR_LINES = 3;
export const LOG_SLOT_LINES = 2;
export const BOTTOM_RESERVED_LINES = STATUS_BAR_LINES + LOG_SLOT_LINES;
