import { act, fireEvent, screen, within } from '@testing-library/react';

export { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
export { createMemoryRouter } from 'react-router';
export { App } from '@/app/App';
export { createAppRouter } from '@/app/router/createAppRouter';

export async function click(name: string | RegExp): Promise<void> {
  const element = await screen.findByRole('button', { name });
  await act(async () => {
    fireEvent.click(element);
  });
}

export async function confirmExitDialog(): Promise<void> {
  const dialog = await screen.findByRole('alertdialog');
  await act(async () => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keluar' }));
  });
}
