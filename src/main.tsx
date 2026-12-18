import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import './utils/apiConfig.ts';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const base = import.meta.env.BASE_URL; // "/Remix1-new/"
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base, updateViaCache: 'none' })
      .then((reg) => reg.update())
      .catch((err) => console.error('[PWA] SW registration failed:', err));
  });
}
