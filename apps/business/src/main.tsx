import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { useTranslation } from 'react-i18next';
import { UiProvider } from '@dauphine-ey/ui';
import './index.css';
import { isLanguage } from './i18n';
import { queryClient } from './api/queries';
import { AuthProvider } from './auth/AuthContext';
import { ComfortProvider } from './comfort';
import { router } from './router';

/** Gives the shared components the language chosen in the business space. */
function LanguageBridge({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const language = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'fr';
  return <UiProvider locale={language}>{children}</UiProvider>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageBridge>
          <ComfortProvider>
            <RouterProvider router={router} />
          </ComfortProvider>
        </LanguageBridge>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
