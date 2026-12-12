import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import './index.css';
import { App } from './app/App';
import { routes } from './app/routes';

if (__DEMO__) {
  const { worker } = await import('./mocks/browser');
  await worker.start({ quiet: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App router={createBrowserRouter(routes)} />
  </StrictMode>,
);
