import type { DriveState, Status } from './types';

export function warningsFor(s: DriveState, status: Status, answered: number): string[] {
  const logs: string[] = [];
  if (s.queue.length > 0) {
    logs.push(`Peringatan: ${s.queue.length} jawaban tidak terpakai (sesi sudah ${status}).`);
  }
  if (s.paused && status === 'incomplete') {
    logs.push('Peringatan: quiz berhenti dalam keadaan pause (kirim :resume sebelum jawaban berikutnya).');
  }
  if (status === 'incomplete' && answered < s.run.total && !s.paused) {
    logs.push(
      `Peringatan: sesi berhenti di soal ${s.run.position}/${s.run.total} karena jawaban habis (tambah --answer atau --auto).`,
    );
  }
  return logs;
}
