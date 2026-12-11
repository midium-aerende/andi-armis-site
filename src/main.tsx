import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App.tsx';
import SiteBuilder from './components/SiteBuilder.tsx';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
// @ts-expect-error CSS imports are handled by the bundler.
import './index.css';

import ErrorBoundary from './components/ErrorBoundary';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/builder" element={
            <ProtectedRoute>
              <SiteBuilder />
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
