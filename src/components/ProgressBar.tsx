import { usePhotoStore } from '../store/usePhotoStore';

const STEP_LABELS: Record<string, string> = {
  scanning: '扫描文件',
  reading: '读取EXIF',
  hashing: '计算哈希',
  organizing: '整理照片',
};

export function ProgressBar() {
  const progress = usePhotoStore((state) => state.progress);
  const isProcessing = usePhotoStore((state) => state.isProcessing);

  if (!progress && !isProcessing) return null;

  const percent = progress && progress.total > 0 ? (progress.current / progress.total) * 100 : 0;
  const stepLabel = progress ? STEP_LABELS[progress.step] : '';

  return (
    <div className="fixed top-0 left-0 right-0 z-50 border-b-2 border-amber-500 bg-neutral-950">
      <div className="px-6 py-3">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="h-1 w-full overflow-hidden border border-neutral-700 bg-neutral-800">
              <div
                className="h-full bg-amber-500 transition-all duration-300 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-3 font-mono text-sm">
            <span className="text-amber-500">{stepLabel}</span>
            {progress && progress.total > 0 && (
              <span className="text-neutral-400">
                {progress.current} / {progress.total}
              </span>
            )}
          </div>
        </div>
        {progress && (
          <p className="mt-1 font-mono text-xs text-neutral-500">
            {progress.message}
          </p>
        )}
      </div>
    </div>
  );
}
