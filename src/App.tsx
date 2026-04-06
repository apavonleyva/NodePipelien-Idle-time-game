import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { ImageGenPanel } from '@/components/image/ImageGenPanel';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

const HomePage = lazy(() => import('@/pages/HomePage'));
const EditorPage = lazy(() => import('@/pages/EditorPage'));

function LoadingFallback(): JSX.Element {
  return (
    <div className="flex-1 flex items-center justify-center"
      style={{ backgroundColor: 'var(--game-bg-base)', color: 'var(--game-text-muted)' }}>
      Loading...
    </div>
  );
}

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <ErrorBoundary label="app">
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/editor" element={<EditorPage />} />
          </Routes>
        </Suspense>
        {/* ImageGenPanel renders as a portal to document.body — safe outside Suspense */}
        <ImageGenPanel />
      </ErrorBoundary>
    </BrowserRouter>
  );
}
