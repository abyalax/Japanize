import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, type RouteObject } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { createAppRouter } from '@/app/router/createAppRouter';
import { DARK_QUERY, THEME_STORAGE_KEY } from '@/lib/theme/theme';

let systemDark = false;
const listeners = new Set<() => void>();
const isDark = () => document.documentElement.classList.contains('dark');
const renderApp = () => {
  const create = (routes: RouteObject[]) => createMemoryRouter(routes, { initialEntries: ['/settings'] });
  return render(<App app={createAppRouter({ create })} />);
};
// Settings dimuat lazy: tunggu tombolnya muncul
const click = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }));

function changeSystem(dark: boolean) {
  systemDark = dark;
  for (const listener of listeners) listener();
}

beforeEach(() => {
  systemDark = false;
  localStorage.clear();
  document.documentElement.className = '';
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query === DARK_QUERY && systemDark;
    },
    // hanya listener theme yang dihitung; useIsDesktop juga memakai matchMedia
    addEventListener: (_: string, listener: () => void) => query === DARK_QUERY && listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => query === DARK_QUERY && listeners.delete(listener),
  }));
});

afterEach(() => {
  cleanup();
  listeners.clear();
  vi.unstubAllGlobals();
});

describe('theme', () => {
  it('default light walaupun sistem dark', () => {
    systemDark = true;
    renderApp();
    expect(isDark()).toBe(false);
  });

  it('menyimpan pilihan dark', async () => {
    renderApp();
    await click('Gelap');
    expect(isDark()).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('system mengikuti perubahan sistem, lalu berhenti setelah pilih light', async () => {
    renderApp();
    await click('Sistem');
    changeSystem(true);
    expect(isDark()).toBe(true);
    await click('Terang');
    expect(isDark()).toBe(false);
    expect(listeners.size).toBe(0);
  });

  it('tetap jalan saat localStorage diblokir', async () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    renderApp();
    await click('Gelap');
    expect(isDark()).toBe(true);
  });
});
