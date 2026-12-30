type Target = 'dashboard' | 'learn';

let target: Target = 'dashboard';

export function setKanaReturn(next: Target): void {
  target = next;
}

/** Tujuan saat layar kana ditutup; kembali ke default setelah dipakai. */
export function takeKanaReturn(): Target {
  const current = target;
  target = 'dashboard';
  return current;
}
