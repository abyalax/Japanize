/**
 * "42m" pada atau di atas satu menit, "45s" di bawahnya (§7: "ditampilkan 42m, di bawah 1 menit 45s"),
 * dan "1h 05m" pada atau di atas satu jam (perluasan yang masuk akal untuk sesi panjang; lihat DECISIONS.md).
 */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  return remMinutes === 0 ? `${hours}h` : `${hours}h ${String(remMinutes).padStart(2, '0')}m`;
}
