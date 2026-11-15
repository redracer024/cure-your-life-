import {StrictMode, lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './atlas/atlas-theme.css';

// The Video Studio lives outside the app shell on purpose: it is not a tab, it
// is not in the navigation, and the hash router cannot reach it. Opening the URL
// is still not permission — every request it makes is authorized server-side.
const VideoStudio = lazy(() => import('./components/studio/VideoStudio').then((module) => ({ default: module.VideoStudio })));

const isStudioRoute = new URLSearchParams(window.location.search).has('studio');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isStudioRoute ? (
      <Suspense fallback={<div className="studio-shell"><p className="studio-empty" role="status">Loading the Studio…</p></div>}>
        <VideoStudio />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
