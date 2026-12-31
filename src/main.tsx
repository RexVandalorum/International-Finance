import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Root } from './ui/Root';
import { StartupGuard } from './ui/StartupGuard';
import './ui/fonts.css';
import './ui/themes.css';
import './ui/styles.css';
import { applyTheme, loadTheme } from './ui/theme';
import { keepOfflineCopy } from './ui/installable';

applyTheme(loadTheme());
keepOfflineCopy();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StartupGuard>
      <Root />
    </StartupGuard>
  </StrictMode>,
);
