import { FolderOpen, Grid3X3, Copy, Calendar, Folder, AlertTriangle, Film } from 'lucide-react';
import { usePhotoStore, getYearStats } from '../store/usePhotoStore';
import { useIpc } from '../hooks/useIpc';

export function Sidebar() {
  const folderPath = usePhotoStore((state) => state.folderPath);
  const photos = usePhotoStore((state) => state.photos);
  const duplicates = usePhotoStore((state) => state.duplicates);
  const setFolderPath = usePhotoStore((state) => state.setFolderPath);
  const setPhotos = usePhotoStore((state) => state.setPhotos);
  const setDuplicates = usePhotoStore((state) => state.setDuplicates);
  const setIsProcessing = usePhotoStore((state) => state.setIsProcessing);
  const setFilterYear = usePhotoStore((state) => state.setFilterYear);
  const filterYear = usePhotoStore((state) => state.filterYear);
  const viewMode = usePhotoStore((state) => state.viewMode);
  const setViewMode = usePhotoStore((state) => state.setViewMode);
  const setProgress = usePhotoStore((state) => state.setProgress);
  const { selectFolder, processPhotos } = useIpc();

  const yearStats = getYearStats(photos);

  const handleSelectFolder = async () => {
    try {
      const result = await selectFolder();
      if (result.path) {
        setFolderPath(result.path);
        setIsProcessing(true);
        setProgress(null);

        const data = await processPhotos(result.path);
        setPhotos(data.photos);
        setDuplicates(data.duplicates);
        setIsProcessing(false);
      }
    } catch (error) {
      console.error('handleSelectFolder error:', error);
      alert('处理照片失败: ' + (error as Error).message);
      setIsProcessing(false);
    }
  };

  const totalSize = photos.reduce((sum, p) => sum + p.fileSize, 0);
  const totalSizeGB = (totalSize / 1024 / 1024 / 1024).toFixed(2);
  const unknownYearCount = photos.filter((p) => !p.year).length;

  return (
    <div className="flex h-full w-72 flex-col border-r-2 border-neutral-800 bg-neutral-950">
      <div className="border-b-2 border-neutral-800 p-4">
        <h1 className="mb-1 font-mono text-xl font-bold tracking-tight text-amber-500">
          PHOTO.ORG
        </h1>
        <p className="font-mono text-xs text-neutral-500">
          照片智能整理工具
        </p>
      </div>

      <div className="border-b-2 border-neutral-800 p-4">
        <button
          onClick={handleSelectFolder}
          className="flex w-full items-center gap-2 border-2 border-amber-500 bg-amber-500 px-4 py-3 font-mono text-sm font-bold text-neutral-950 transition-all hover:bg-amber-400 active:translate-y-0.5"
        >
          <FolderOpen className="h-4 w-4" />
          导入照片文件夹
        </button>

        {folderPath && (
          <div className="mt-3">
            <p className="truncate font-mono text-[10px] text-neutral-500">
              {folderPath}
            </p>
          </div>
        )}
      </div>

      <div className="border-b-2 border-neutral-800 p-4">
        <h3 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-neutral-400">
          视图模式
        </h3>
        <div className="space-y-2">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex w-full items-center gap-3 border-2 px-3 py-2 font-mono text-sm transition-all ${
              viewMode === 'grid'
                ? 'border-amber-500 bg-neutral-900 text-amber-500'
                : 'border-neutral-800 text-neutral-400 hover:border-neutral-600 hover:text-neutral-200'
            }`}
          >
            <Grid3X3 className="h-4 w-4" />
            照片网格
          </button>
          <button
            onClick={() => setViewMode('duplicates')}
            className={`flex w-full items-center gap-3 border-2 px-3 py-2 font-mono text-sm transition-all ${
              viewMode === 'duplicates'
                ? 'border-amber-500 bg-neutral-900 text-amber-500'
                : 'border-neutral-800 text-neutral-400 hover:border-neutral-600 hover:text-neutral-200'
            }`}
          >
            <Copy className="h-4 w-4" />
            重复检测
            {duplicates.length > 0 && (
              <span className="ml-auto bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-neutral-950">
                {duplicates.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setViewMode('slideshow')}
            className={`flex w-full items-center gap-3 border-2 px-3 py-2 font-mono text-sm transition-all ${
              viewMode === 'slideshow'
                ? 'border-amber-500 bg-neutral-900 text-amber-500'
                : 'border-neutral-800 text-neutral-400 hover:border-neutral-600 hover:text-neutral-200'
            }`}
          >
            <Film className="h-4 w-4" />
            年度影集
          </button>
        </div>
      </div>

      {photos.length > 0 && (
        <div className="border-b-2 border-neutral-800 p-4">
          <h3 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-neutral-400">
            统计信息
          </h3>
          <div className="space-y-2 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-neutral-500">照片总数</span>
              <span className="font-bold text-neutral-200">{photos.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">总大小</span>
              <span className="font-bold text-neutral-200">{totalSizeGB} GB</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">年份分组</span>
              <span className="font-bold text-neutral-200">{yearStats.length}</span>
            </div>
            {duplicates.length > 0 && (
              <div className="flex justify-between text-amber-500">
                <span className="flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  疑似重复
                </span>
                <span className="font-bold">{duplicates.length} 组</span>
              </div>
            )}
          </div>
        </div>
      )}

      {photos.length > 0 && (
        <div className="flex-1 overflow-y-auto p-4">
          <h3 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-neutral-400">
            按年份筛选
          </h3>
          <div className="space-y-1">
            <button
              onClick={() => setFilterYear(null)}
              className={`flex w-full items-center justify-between border-l-2 px-3 py-1.5 font-mono text-xs transition-colors ${
                filterYear === null
                  ? 'border-amber-500 bg-neutral-900 text-amber-500'
                  : 'border-transparent text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <Calendar className="h-3 w-3" />
                全部
              </span>
              <span>{photos.length}</span>
            </button>

            {yearStats.map((stat) => (
              <button
                key={stat.year}
                onClick={() => setFilterYear(stat.year === 0 ? null : stat.year)}
                className={`flex w-full items-center justify-between border-l-2 px-3 py-1.5 font-mono text-xs transition-colors ${
                  filterYear === stat.year
                    ? 'border-amber-500 bg-neutral-900 text-amber-500'
                    : 'border-transparent text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Folder className="h-3 w-3" />
                  {stat.year === 0 ? '未知年份' : stat.year}
                </span>
                <span>{stat.count}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
