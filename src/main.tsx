import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import { defineCustomElements } from '@ionic/pwa-elements/loader';

// Initialize Capacitor PWA elements safely
try {
  defineCustomElements(window);
} catch (error) {
  console.warn('[main] PWA elements initialization skipped:', error);
}

function renderFatalFallback(container: HTMLElement | null) {
  const target = container || document.body;
  if (!target) return;
  target.textContent = '';

  const wrap = document.createElement('div');
  wrap.style.cssText =
    'min-height:100dvh;background:#0E0F10;color:#F2F2F0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;gap:16px;box-sizing:border-box;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

  const card = document.createElement('div');
  card.style.cssText =
    'width:100%;max-width:340px;background:#17181A;border:1px solid #26282C;border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px;box-sizing:border-box;';

  const title = document.createElement('h1');
  title.textContent = 'Something went wrong';
  title.style.cssText = 'margin:0;font-size:1.375rem;font-weight:600;color:#F2F2F0;letter-spacing:-0.02em;';

  const body = document.createElement('p');
  body.textContent = 'Sculptr Lab could not start. Your saved data is safe.';
  body.style.cssText = 'margin:0;font-size:0.8125rem;line-height:1.45;color:#9A9DA3;';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Reload';
  btn.style.cssText =
    'height:48px;width:100%;border:none;border-radius:12px;background:#C87533;color:#0E0F10;font-size:0.9375rem;font-weight:600;cursor:pointer;';
  btn.onclick = () => window.location.reload();

  card.appendChild(title);
  card.appendChild(body);
  card.appendChild(btn);
  wrap.appendChild(card);
  target.appendChild(wrap);
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  renderFatalFallback(null);
} else {
  try {
    createRoot(rootElement).render(
      <StrictMode>
        <ErrorBoundary fullScreen>
          <App />
        </ErrorBoundary>
      </StrictMode>,
    );
    rootElement.setAttribute('data-app-mounted', '1');
  } catch (error) {
    console.error('[main] Failed to mount app:', error);
    renderFatalFallback(rootElement);
  }
}
