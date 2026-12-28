import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

/**
 * Semua warna menunjuk CSS variable di styles/tokens.css. Token berupa hex, jadi modifier
 * opacity (mis. bg-primary/10) tidak menghasilkan CSS apa pun — jangan dipakai.
 * Nama `accent` dan `muted` mengikuti arti shadcn, bukan --accent milik desain.
 */
const surfaceSoft = { DEFAULT: 'var(--surface-soft)', foreground: 'var(--text-ink)' };
const card = { DEFAULT: 'var(--surface)', foreground: 'var(--text-ink)' };

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: { DEFAULT: 'var(--surface)', soft: 'var(--surface-soft)' },
        border: 'var(--border)',
        ink: 'var(--text-ink)',
        success: { DEFAULT: 'var(--success-text)', bg: 'var(--success-bg)', border: 'var(--success-border)' },
        error: { DEFAULT: 'var(--error-text)', bg: 'var(--error-bg)', border: 'var(--error-border)' },

        // jembatan shadcn
        background: 'var(--bg)',
        foreground: 'var(--text-ink)',
        primary: { DEFAULT: 'var(--primary)', foreground: 'var(--bg)' },
        secondary: surfaceSoft,
        accent: surfaceSoft,
        muted: { DEFAULT: 'var(--surface-soft)', foreground: 'var(--text-muted)' },
        card,
        popover: card,
        destructive: { DEFAULT: 'var(--error-text)', foreground: 'var(--error-bg)' },
        input: 'var(--border)',
        ring: 'var(--primary)',
        sidebar: {
          DEFAULT: 'var(--surface)',
          foreground: 'var(--text-ink)',
          primary: 'var(--primary)',
          'primary-foreground': 'var(--bg)',
          accent: 'var(--surface-soft)',
          'accent-foreground': 'var(--text-ink)',
          border: 'var(--border)',
          ring: 'var(--primary)',
        },
      },
    },
  },
  plugins: [animate],
} satisfies Config;
