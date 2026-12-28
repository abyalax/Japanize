import { act, fireEvent, screen } from '@testing-library/react';

export { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
export { createMemoryRouter } from 'react-router';
export { App } from '@/app/App';
export { createAppRouter } from '@/app/router/createAppRouter';

export async function click(name: string | RegExp): Promise<void> {
  const element = await screen.findByRole('button', { name });
  await act(async () => {
    fireEvent.click(element);
  });
}
