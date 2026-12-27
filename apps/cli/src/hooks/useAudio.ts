import { useEffect, useMemo, useRef } from 'react';
import type { Screen } from '../commands';
import { type AudioService, createAudioService } from '../shared/lib/audio';
import { type AppContext, resolveHome } from '../shared/lib/db';

/** Layanan audio sesi ini, plus efek tik saat pindah layar (P3.2.2). Layar pertama tidak berbunyi. */
export function useAudio(app: AppContext, _screen: Screen): AudioService {
  const audio = useMemo(() => createAudioService(app.db, app.dataDir, resolveHome()), [app.db, app.dataDir]);
  const navigated = useRef(false);
  useEffect(() => {
    if (!navigated.current) {
      navigated.current = true;
      return;
    }
    audio.playSfx('navigate');
  }, [audio]);
  return audio;
}
