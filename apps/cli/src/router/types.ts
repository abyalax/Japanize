import type { ComponentType } from 'react';

export interface TuiMeta {
  /** who owns "/", Esc, "?" and Alt+arrows */
  keys: 'shell' | 'palette' | 'screen';
  header: 'full' | 'compact';
  ownsEscape?: boolean;
  ownsCtrlF?: boolean;
  /** the screen uses ↑↓, so the viewport must not scroll */
  ownsArrows?: boolean;
}

export interface CliRoute {
  meta: TuiMeta;
  Component: ComponentType;
}

export const SHELL_META: TuiMeta = { keys: 'shell', header: 'compact' };
