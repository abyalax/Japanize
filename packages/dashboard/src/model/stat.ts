/**
 * Satu angka berlabel. `status: 'unavailable'` berarti nilainya tidak bisa dihitung (bukan nol); `value`
 * tetap diisi (biasanya "-") dan `reason` menjelaskan kenapa, supaya widget tidak pernah mengarang angka.
 */
export interface Stat {
  id: string;
  label: string;
  value: string;
  status: 'ok' | 'unavailable';
  reason?: string;
}

export function stat(id: string, label: string, value: string): Stat {
  return { id, label, value, status: 'ok' };
}

export function unavailableStat(id: string, label: string, reason: string, placeholder = '-'): Stat {
  return { id, label, value: placeholder, status: 'unavailable', reason };
}
