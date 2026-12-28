import { useEffect, useRef } from 'react';

/** Tombol angka memilih jawaban sesuai nomor di layar. */
export function useChoiceKeys(total: number, onChoose: (position: number) => void): void {
  const choose = useRef(onChoose);
  choose.current = onChoose;

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      // dialog konfirmasi sedang terbuka: jangan menjawab di belakangnya
      if (document.querySelector('[role="alertdialog"]')) return;
      const position = Number(event.key) - 1;
      if (Number.isInteger(position) && position >= 0 && position < total) choose.current(position);
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [total]);
}
