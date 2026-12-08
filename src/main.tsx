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

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
