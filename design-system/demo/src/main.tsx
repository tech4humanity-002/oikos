import React from 'react';
import { createRoot } from 'react-dom/client';
import { Theme } from '@astryxdesign/core/theme';
import { t4hPortfolioTheme } from '../../t4h-portfolio-theme';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/fonts.css';
import '../../portfolio-tokens.css';
import './style.css';
import './generated/t4h-portfolio.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Theme theme={t4hPortfolioTheme}>
      <App />
    </Theme>
  </React.StrictMode>,
);