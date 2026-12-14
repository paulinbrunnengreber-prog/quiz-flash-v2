import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Clean legacy poisoned caches (`quizflash-bank-shards`) on Safari/Chrome mobile
if (typeof window !== 'undefined' && 'caches' in window) {
  window.caches
    .keys()
    .then((keys) =>
      Promise.all(
        keys
          .filter((key) => key === 'quizflash-bank-shards')
          .map((key) => window.caches.delete(key))
      )
    )
    .catch(() => {});
}

if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      for (const reg of registrations) {
        void reg.unregister();
      }
    })
    .catch(() => {});
} else if (!import.meta.env.DEV && 'serviceWorker' in navigator) {
  // Proactively check for updated SW on load so old cache cannot trap mobile Safari/Chrome
  navigator.serviceWorker
    .getRegistration()
    .then((reg) => {
      if (reg) {
        void reg.update();
      }
    })
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
