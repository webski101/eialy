import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/vt323/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './styles/base.css';
import './styles/eras.css';
import App from './App';

try {
  localStorage.setItem('eialy:hits', String(Number(localStorage.getItem('eialy:hits') ?? 0) + 1));
} catch {
  /* private mode */
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
