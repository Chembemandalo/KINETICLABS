import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Initialize theme immediately on mount from cookie
const themeMatch = document.cookie.match(new RegExp('(?:^|;\\s*)theme=([^;]*)'));
const savedTheme = themeMatch ? decodeURIComponent(themeMatch[1]) : null;
if (savedTheme === 'dark') {
  document.documentElement.classList.add('dark');
  document.documentElement.classList.remove('light');
} else {
  document.documentElement.classList.add('light');
  document.documentElement.classList.remove('dark');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
