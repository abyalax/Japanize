import { detectLocale, type Locale, SHELL, systemLanguages, WEB_UI } from '@japanize/i18n';
import type { RouteId } from '@japanize/router';
import { useSyncExternalStore } from 'react';

const KEY = 'japanize.locale';
const listeners = new Set<() => void>();

function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'id' || saved === 'en') return saved;
  } catch {}
  return detectLocale(systemLanguages());
}

let current = initialLocale();
if (typeof document !== 'undefined') document.documentElement.lang = current;

export function setLocale(next: Locale): void {
  if (typeof document !== 'undefined') document.documentElement.lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {}
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useShellText() {
  const text = SHELL[useSyncExternalStore(subscribe, () => current)];
  const short: Partial<Record<RouteId, string>> = text.short;
  return {
    title: (id: RouteId) => text.titles[id],
    label: (id: RouteId) => short[id] ?? text.titles[id],
    group: (name: string) => text.groups[name as keyof typeof text.groups] ?? name,
  };
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, () => current);
}

/** Pilih katalog sesuai locale yang aktif; ikut berganti saat bahasa diubah. */
export function useMessages<T>(catalog: Record<Locale, T>): T {
  return catalog[useLocale()];
}

/** Teks UI web (`WEB_UI`) untuk bahasa yang aktif. */
export function useWebUi() {
  return useMessages(WEB_UI);
}
