import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { createAppRouter } from '@/app/router/createAppRouter';
import { THEME_STORAGE_KEY } from '@/lib/theme/theme';

let systemDark = false;
const listeners = new Set<() => void>();
const isDark = () => document.documentElement.classList.contains('dark');
const renderApp = () => render(<App app={createAppRouter({ create: createMemoryRouter })} />);
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

function changeSystem(dark: boolean) {
  systemDark = dark;
  for (const listener of listeners) listener();
}

beforeEach(() => {
  systemDark = false;
  localStorage.clear();
  document.documentElement.className = '';
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return systemDark;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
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

  it('menyimpan pilihan dark', () => {
    renderApp();
    click('Dark');
    expect(isDark()).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('system mengikuti perubahan sistem, lalu berhenti setelah pilih light', () => {
    renderApp();
    click('System');
    changeSystem(true);
    expect(isDark()).toBe(true);
    click('Light');
    expect(isDark()).toBe(false);
    expect(listeners.size).toBe(0);
  });

  it('tetap jalan saat localStorage diblokir', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    renderApp();
    click('Dark');
    expect(isDark()).toBe(true);
  });
});
