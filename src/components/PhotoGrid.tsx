import { usePhotoStore, getPhotosByYear } from '../store/usePhotoStore';
import { PhotoCard } from './PhotoCard';

export function PhotoGrid() {
  const photos = usePhotoStore((state) => state.photos);
  const filterYear = usePhotoStore((state) => state.filterYear);
  const duplicates = usePhotoStore((state) => state.duplicates);

  const filteredPhotos = getPhotosByYear(photos, filterYear);

  const duplicatePhotoIds = new Set<string>();
  duplicates.forEach((d) => {
    duplicatePhotoIds.add(d.photo1Id);
    duplicatePhotoIds.add(d.photo2Id);
  });

  if (photos.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-6xl">📷</div>
          <h2 className="mb-2 font-mono text-xl font-bold text-neutral-300">
            暂无照片
          </h2>
          <p className="font-mono text-sm text-neutral-500">
            点击左侧「导入照片文件夹」开始整理
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4">
      {filterYear !== null && (
        <div className="mb-4 flex items-center gap-2 border-b-2 border-neutral-800 pb-3">
          <h2 className="font-mono text-lg font-bold text-amber-500">
            {filterYear === 0 ? '未知年份' : filterYear}
          </h2>
          <span className="font-mono text-sm text-neutral-500">
            ({filteredPhotos.length} 张照片)
          </span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
        {filteredPhotos.map((photo) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            isDuplicate={duplicatePhotoIds.has(photo.id)}
          />
        ))}
      </div>

      {filteredPhotos.length === 0 && (
        <div className="flex h-64 items-center justify-center">
          <p className="font-mono text-sm text-neutral-500">
            该年份没有照片
          </p>
        </div>
      )}
    </div>
  );
}
