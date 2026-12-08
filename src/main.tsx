import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { seedLists } from './data/seed';
import './styles/tokens.css';
import './styles/app.css';
import './styles/layout.css';

void seedLists().catch((error: unknown) => {
  console.error('Не удалось загрузить исходные перечни в IndexedDB:', error);
});

// Service worker регистрируем явно: так обновление сборки применяется
// сразу, а не после ручной очистки кэша в браузере.
if (import.meta.env.PROD) {
  void import('virtual:pwa-register')
    .then(({ registerSW }) =>
      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          registration?.addEventListener('updatefound', () => {
            const worker = registration.installing;
            worker?.addEventListener('statechange', () => {
              if (worker.state === 'installed' && navigator.serviceWorker.controller) {
                // Новая сборка готова — обновляем страницу.
                window.location.reload();
              }
            });
          });
        },
      }),
    )
    .catch(() => {
      /* service worker недоступен — работаем без офлайн-режима */
    });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
