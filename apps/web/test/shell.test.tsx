import { ROUTE_IDS } from '@japanize/router';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { BOTTOM_NAV, NAV_ITEMS } from '@/app/navigation';
import { createAppRouter } from '@/app/router/createAppRouter';
import { BottomNav } from '@/components/BottomNav';
import { SIDEBAR_COLLAPSIBLE_KEY, SIDEBAR_VARIANT_KEY, SIDEBAR_VARIANTS, type SidebarVariant } from '@/lib/sidebarVariant';
import { DESKTOP_QUERY } from '@/lib/useIsDesktop';

let desktop = false;

beforeEach(() => {
  desktop = false;
  localStorage.clear();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === DESKTOP_QUERY && desktop,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setup(entry = '/') {
  const app = createAppRouter({ create: (routes) => createMemoryRouter(routes, { initialEntries: [entry] }) });
  render(<App app={app} />);
  const path = () => app.router.state.location.pathname;
  return { ...app, path };
}

const click = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};
const button = (name: string) => screen.getByRole('button', { name });
const primary = () => screen.queryByRole('navigation', { name: 'Utama' });
const menu = () => screen.queryByRole('navigation', { name: 'Menu' });
const inMenu = (name: string) => within(screen.getByRole('navigation', { name: 'Menu' })).getByRole('button', { name });
const findInMenu = async (name: string) =>
  within(await screen.findByRole('navigation', { name: 'Menu' })).findByRole('button', { name });
const shortcut = async () => {
  await act(async () => {
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
  });
};

describe('konfigurasi menu', () => {
  it('semua route punya tempat di menu, tepat sekali', () => {
    expect(NAV_ITEMS.map((item) => item.id).sort()).toEqual([...ROUTE_IDS].sort());
  });

  it('urutan bottom nav mengikuti desain', () => {
    expect(BOTTOM_NAV.map((item) => item.id)).toEqual(['dashboard', 'words', 'quiz', 'review', 'stats']);
  });
});

describe('shell mobile', () => {
  it('bottom nav menandai halaman aktif; di luar 5 item tidak ada yang aktif', async () => {
    const app = setup();
    await click(button('Kosakata'));
    expect(app.path()).toBe('/words');
    expect(button('Kosakata').getAttribute('aria-current')).toBe('page');
    await act(async () => app.navigator.go('help'));
    expect(primary()?.querySelector('[aria-current]')).toBeNull();
  });

  it.each([
    '/quiz?session=1',
    '/build?session=1',
    '/translate?session=1',
    '/pola?session=1',
    '/kanaquiz',
  ])('%s memakai layout fokus', (entry) => {
    setup(entry);
    expect(primary()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Buka menu' })).toBeNull();
  });

  it('back tanpa history menuju dashboard', async () => {
    const app = setup('/words');
    await click(button('Kembali'));
    expect(app.path()).toBe('/');
  });

  it('back mengikuti history', async () => {
    const app = setup('/help');
    await act(async () => app.navigator.go('words'));
    await click(button('Kembali'));
    expect(app.path()).toBe('/help');
  });

  it('drawer: tanpa item bottom nav, Esc menutup dan fokus kembali ke tombol menu', async () => {
    setup();
    expect(menu()).toBeNull();
    button('Buka menu').focus();
    await click(button('Buka menu'));
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: 'Kosakata' })).toBeNull();
    await act(async () => {
      fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    });
    await vi.waitFor(() => expect(menu()).toBeNull());
    // Radix mengembalikan fokus lewat setTimeout, setelah drawer hilang
    await vi.waitFor(() => expect(document.activeElement).toBe(button('Buka menu')));
  });

  it('drawer: memilih halaman memindahkan dan menutup', async () => {
    const app = setup();
    await click(button('Buka menu'));
    await click(inMenu('Kanji'));
    expect(app.path()).toBe('/kanji');
    await vi.waitFor(() => expect(menu()).toBeNull());
  });

  it('pilihan gaya sidebar tidak tampil di layar kecil', () => {
    setup('/settings');
    expect(screen.queryByRole('button', { name: 'Melayang' })).toBeNull();
  });
});

describe('sidebar desktop', () => {
  beforeEach(() => {
    desktop = true;
  });

  it('memuat item bottom nav dan menandai halaman aktif', () => {
    setup('/review');
    expect(inMenu('Ulasan').getAttribute('aria-current')).toBe('page');
    expect(inMenu('Kosakata')).toBeTruthy();
  });

  it('default Fixed; ganti gaya tidak me-reset halaman dan tersimpan', async () => {
    setup('/settings');
    const page = screen.getByRole('main');
    const wrapper = () => document.querySelector('[data-variant]')?.getAttribute('data-variant');
    expect(wrapper()).toBe('sidebar');
    // label id dari SETTINGS_TEXT (sidebarFixed/sidebarFloating/sidebarInset)
    const labelId: Record<SidebarVariant, string> = { sidebar: 'Tetap', floating: 'Melayang', inset: 'Inset' };
    for (const variant of [...SIDEBAR_VARIANTS].reverse()) {
      const label = labelId[variant];
      // Settings dimuat lazy: tunggu tombolnya muncul
      await click(await screen.findByRole('button', { name: new RegExp(`^${label}$`, 'i') }));
      expect(wrapper()).toBe(variant);
      expect(localStorage.getItem(SIDEBAR_VARIANT_KEY)).toBe(variant);
      expect(screen.getByRole('main')).toBe(page);
    }
  });

  it('Ctrl+B dan tombol menu membuka-tutup; saat tertutup tidak bisa difokus', async () => {
    localStorage.setItem(SIDEBAR_COLLAPSIBLE_KEY, 'offcanvas');
    setup();
    const state = () => document.querySelector('[data-variant]')?.getAttribute('data-state');
    await shortcut();
    expect(state()).toBe('collapsed');
    expect(document.querySelector('[inert]')).toBeTruthy();
    await click(await screen.findByRole('button', { name: 'Tampilkan/sembunyikan sidebar' }));
    expect(state()).toBe('expanded');
    expect(document.querySelector('[inert]')).toBeNull();
  });

  it.each([
    ['icon', 'collapsed'],
    ['none', 'expanded'],
  ])('collapsible=%s: Ctrl+B memberi state %s dan menu tetap bisa difokus', async (mode, expected) => {
    localStorage.setItem(SIDEBAR_COLLAPSIBLE_KEY, mode);
    setup();
    await shortcut();
    expect(document.querySelector('[data-variant]')?.getAttribute('data-state')).toBe(expected);
    expect(document.querySelector('[inert]')).toBeNull();
    expect(await findInMenu('Kosakata')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tampilkan/sembunyikan sidebar' }) === null).toBe(mode === 'none');
  });

  it('navbar desktop: tombol theme menukar light dan dark', async () => {
    setup();
    await click(button('Ganti tema'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    await click(button('Ganti tema'));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});

describe('titik review', () => {
  it.each([true, false])('reviewDue=%s', (due) => {
    render(<BottomNav items={BOTTOM_NAV} active="dashboard" onSelect={() => {}} reviewDue={due} />);
    expect(screen.queryByTestId('review-dot') !== null).toBe(due);
  });
});
