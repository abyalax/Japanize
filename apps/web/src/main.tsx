import '@/styles/fonts';
import '@/styles/index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { createAppRouter } from '@/app/router/createAppRouter';
import { registerServiceWorker } from '@/lib/serviceWorker';

const root = document.getElementById('root');
if (!root) throw new Error('#root tidak ditemukan');

// dibuat di luar React agar StrictMode tidak membuat router dua kali
const app = createAppRouter();

createRoot(root).render(
  <StrictMode>
    <App app={app} />
  </StrictMode>,
);

registerServiceWorker();
void import('@/styles/fontsFallback');
