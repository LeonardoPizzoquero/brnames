import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource-variable/schibsted-grotesk';
import '@fontsource/alfa-slab-one';

import App from './App.tsx';
import './index.css';
import { countVisits } from './visits.ts';

const root = document.getElementById('root');
if (!root) throw new Error('missing #root element');

// The page started: the next failure may reload it again. See scripts/page.mjs.
sessionStorage.removeItem('retried');
countVisits();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
