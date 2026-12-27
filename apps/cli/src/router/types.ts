import type { ComponentType } from 'react';

export interface TuiMeta {
  /** who owns "/", Esc, "?" and Alt+arrows */
  keys: 'shell' | 'palette' | 'screen';
  header: 'full' | 'compact';
  ownsEscape?: boolean;
  ownsCtrlF?: boolean;
  /** the screen uses ↑↓, so the viewport must not scroll */
  ownsArrows?: boolean;
  /** pages itself: gets exactly the viewport height and clips at the bottom, never at the top */
  selfPaged?: boolean;
}

export interface CliRoute {
  meta: TuiMeta;
  Component: ComponentType;
}

export const SHELL_META: TuiMeta = { keys: 'shell', header: 'compact' };
