/**
 * LearnHost: jembatan antara engine onboarding dan UI interaktif (tanpa React, bisa disubscribe).
 *
 * Engine tidak menjalankan quiz. Saat flow masuk ke state `running`, host menjalankan perintah launch
 * lewat registry (layar quiz/build/translate/kalimat terbuka seperti biasa) dan menautkan sesi itu ke
 * unitnya (`link`). Begitu sesi selesai, layar sesi memanggil `report()` dan host meneruskan hasilnya ke
 * `engine.recordResult`. Meninggalkan layar sesi memanggil `settle()`.
 */
import {
  type FlowEvent,
  type FlowState,
  type JlptLevel,
  type OnboardingEngine,
  RETRY_COMMAND,
  sameRef,
  type UnitRef,
  type UnitResult,
} from '@japanize/onboarding';
import type { ContentSource } from './content.js';

/** Maksud yang dibawa command /learn, /path, /welcome, /level (dipakai UI interaktif dan runner statis). */
export type LearnIntent =
  | { type: 'next' }
  | { type: 'open'; ref: UnitRef }
  | { type: 'reset'; confirmed: boolean }
  | { type: 'path' }
  | { type: 'welcome' }
  | { type: 'level'; level?: JlptLevel };

/** Apa yang dilihat command handler dari modul onboarding (CliCtx.learn). */
export interface LearnApi {
  engine: OnboardingEngine;
  request(intent: LearnIntent): void;
}

/** Sesi latihan yang sedang berjalan atas nama sebuah unit. */
export interface SessionLink {
  ref: UnitRef;
  /** graded: hasilnya dicatat sebagai percobaan · practice: latihan ulang kata salah, tidak dicatat */
  kind: 'graded' | 'practice';
  recorded: boolean;
}

export interface HostWiring {
  /** jalankan satu baris perintah lewat registry dengan CliCtx saat ini */
  run: (line: string) => Promise<void>;
  /** pindah ke layar lain */
  navigate: (screen: 'learn') => void;
  log: (message: string) => void;
}

const INTRO_STATES: ReadonlySet<FlowState['name']> = new Set(['welcome', 'startChoice']);

export class LearnHost implements LearnApi {
  private listeners = new Set<() => void>();
  private version = 0;
  private wiring: HostWiring | null = null;
  link: SessionLink | null = null;
  /** `/learn reset` menunggu konfirmasi y/n di layar */
  confirmingReset = false;

  constructor(
    readonly engine: OnboardingEngine,
    private readonly source: ContentSource,
  ) {}

  attach(wiring: HostWiring): void {
    this.wiring = wiring;
  }

  // ---- subscribe (useSyncExternalStore) ------------------------------------------------------
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getVersion = (): number => this.version;
  notify(): void {
    this.version += 1;
    for (const listener of this.listeners) listener();
  }

  /** Konten berubah (deck diimpor, folder data diganti, kata ditambah): buang cache provider. */
  invalidate(): void {
    this.source.invalidate();
    this.notify();
  }

  // ---- alur ----------------------------------------------------------------------------------
  /** Kirim event ke state machine; bila hasilnya `running`, jalankan perintah launch-nya. */
  dispatch(event: FlowEvent): FlowState {
    const before = this.engine.state();
    const after = this.engine.dispatch(event);
    if (after.name === 'running' && before.name !== 'running') this.startSession(after);
    this.notify();
    return after;
  }

  private startSession(state: Extract<FlowState, { name: 'running' }>): void {
    this.link = {
      ref: state.ref,
      kind: state.launch.command === RETRY_COMMAND ? 'practice' : 'graded',
      recorded: false,
    };
    const wiring = this.wiring;
    if (!wiring) return;
    wiring.run(state.launch.command).catch((err: Error) => {
      // Perintah ditolak (mis. data belum ada): batalkan sesi dan kembali ke briefing.
      wiring.log(`Error: ${err.message}`);
      this.settle();
    });
  }

  /** Dipanggil layar sesi saat selesai. Hanya sesi `graded` yang dicatat; `practice` cukup kembali ke briefing. */
  report(build: (ref: UnitRef) => UnitResult): boolean {
    const link = this.link;
    if (!link || link.kind !== 'graded' || link.recorded) return false;
    link.recorded = true;
    try {
      this.engine.recordResult(build(link.ref));
    } catch (err) {
      this.wiring?.log(`Error: ${(err as Error).message}`);
      return false;
    }
    this.notify();
    return true;
  }

  /** Meninggalkan layar sesi: bila belum ada hasil, flow kembali ke briefing. Tautan selalu dilepas. */
  settle(): void {
    this.link = null;
    if (this.engine.state().name === 'running') this.engine.dispatch({ type: 'stop' });
    this.notify();
  }

  /** Kembali ke peta/pengantar ke layar akar tanpa menyentuh progres. */
  private toRoadmap(): void {
    for (let i = 0; i < 6; i++) {
      const state = this.engine.state();
      if (state.name === 'roadmap' || state.name === 'dataCheck') return;
      if (INTRO_STATES.has(state.name)) this.engine.dispatch({ type: 'skip' });
      else if (state.name === 'running') this.engine.dispatch({ type: 'stop' });
      else this.engine.dispatch({ type: 'back' });
    }
  }

  private inIntro(): boolean {
    return INTRO_STATES.has(this.engine.state().name);
  }

  request(intent: LearnIntent): void {
    this.confirmingReset = false;
    switch (intent.type) {
      case 'next':
        this.requestNext();
        break;
      case 'open':
        this.toRoadmap();
        this.dispatch({ type: 'open', ref: intent.ref });
        this.wiring?.navigate('learn');
        break;
      case 'reset':
        if (intent.confirmed) {
          this.engine.resetProgress();
          this.link = null;
          this.wiring?.log('Progres belajar direset. Pengantar akan tampil lagi.');
        } else {
          this.confirmingReset = true;
        }
        this.notify();
        this.wiring?.navigate('learn');
        break;
      case 'path':
        if (!this.inIntro()) this.toRoadmap();
        this.notify();
        this.wiring?.navigate('learn');
        break;
      case 'welcome':
        this.engine.dispatch({ type: 'reset' });
        this.notify();
        this.wiring?.navigate('learn');
        break;
      case 'level':
        this.notify();
        break;
    }
  }

  /** `/learn` dan Enter di dashboard: langsung mulai langkah berikutnya (pengantar dulu bila belum selesai). */
  private requestNext(): void {
    if (this.inIntro()) {
      this.notify();
      this.wiring?.navigate('learn');
      return;
    }
    this.toRoadmap();
    // roadmap -> briefing langkah berikutnya -> running (launch). Tanpa langkah berikutnya: layar peta/selesai.
    const briefing = this.dispatch({ type: 'enter' });
    if (briefing.name === 'briefing') this.dispatch({ type: 'enter' });
    if (this.engine.state().name !== 'running') this.wiring?.navigate('learn');
  }

  /** Tombol "Langkah berikutnya" milik Learn screen ketika tidak ada sesi: sama seperti `/learn`. */
  startNext(): void {
    this.requestNext();
  }

  confirmReset(accepted: boolean): void {
    this.confirmingReset = false;
    if (accepted) {
      this.engine.resetProgress();
      this.link = null;
      this.wiring?.log('Progres belajar direset. Pengantar akan tampil lagi.');
    }
    this.notify();
  }

  isLinkedTo(ref: UnitRef): boolean {
    return this.link !== null && sameRef(this.link.ref, ref);
  }
}
