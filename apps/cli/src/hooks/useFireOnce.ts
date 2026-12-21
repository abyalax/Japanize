import { useEffect, useRef } from 'react';

/** Calls `fire` once, the first time `ready` is true (later renders never fire it again). */
export function useFireOnce(ready: boolean, fire: () => void): void {
  const fired = useRef(false);
  useEffect(() => {
    if (!ready || fired.current) return;
    fired.current = true;
    fire();
  }, [ready, fire]);
}
