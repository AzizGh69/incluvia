import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageProvider } from '@dauphine-ey/i18n';
import './index.css';
import { App } from './App';
import { i18n } from './i18n';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Also gives its language to the shared components of packages/ui. */}
    <LanguageProvider i18n={i18n}>
      <App />
    </LanguageProvider>
  </StrictMode>,
);
