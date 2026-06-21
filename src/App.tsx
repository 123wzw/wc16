import { Sidebar } from './components/Sidebar';
import { PhotoGrid } from './components/PhotoGrid';
import { DetailPanel } from './components/DetailPanel';
import { DuplicateView } from './components/DuplicateView';
import { SlideshowGenerator } from './components/SlideshowGenerator';
import { ProgressBar } from './components/ProgressBar';
import { useIpc } from './hooks/useIpc';
import { usePhotoStore } from './store/usePhotoStore';

function App() {
  const viewMode = usePhotoStore((state) => state.viewMode);
  const isProcessing = usePhotoStore((state) => state.isProcessing);

  useIpc();

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-neutral-950 text-neutral-100">
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />

      <div className="relative flex h-full w-full">
        <Sidebar />

        <main className="relative flex flex-1 flex-col overflow-hidden">
          <ProgressBar />

          <div className="flex flex-1 overflow-hidden pt-[52px]">
            {isProcessing && (
              <div className="absolute inset-0 z-40 bg-neutral-950/70 backdrop-blur-sm" />
            )}

            <div className="flex-1 overflow-hidden">
              {viewMode === 'grid' && <PhotoGrid />}
              {viewMode === 'duplicates' && <DuplicateView />}
              {viewMode === 'slideshow' && <SlideshowGenerator />}
            </div>

            {viewMode !== 'slideshow' && <DetailPanel />}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
