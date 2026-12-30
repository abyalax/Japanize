import { createElement } from 'react';
import { createRepositoryLoader, openRepositories } from '@/data/repositories';
import { App, createAppRouter, createMemoryRouter, render } from './appTestKit';
import { seedFiles } from './seedFiles';

let counter = 0;

/** Aplikasi dengan database sendiri; `prepare` mengisi data sebelum layar dibuka. */
export async function setup(entry: string, prepare?: (name: string) => Promise<unknown>) {
  const name = `practice-${Date.now()}-${++counter}`;
  await prepare?.(name);
  const data = createRepositoryLoader(() => openRepositories(seedFiles(), name));
  const app = createAppRouter({ data, create: (routes) => createMemoryRouter(routes, { initialEntries: [entry] }) });
  render(createElement(App, { app, data }));
  return { ...app, data };
}
