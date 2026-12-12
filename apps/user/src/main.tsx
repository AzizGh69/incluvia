import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router';
import { LanguageProvider } from '@dauphine-ey/i18n';
import 'maplibre-gl/dist/maplibre-gl.css';
import './index.css';
import { App } from './App';
import { queryClient } from './data/queries';
import { i18n } from './i18n';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* Also gives its language to the shared components of packages/ui. */}
      <LanguageProvider i18n={i18n}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </LanguageProvider>
    </QueryClientProvider>
  </StrictMode>,
);
