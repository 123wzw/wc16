import { usePhotoStore } from '../store/usePhotoStore';
import type { Photo } from '../types';

interface PhotoCardProps {
  photo: Photo;
  isDuplicate?: boolean;
  onClick?: () => void;
}

export function PhotoCard({ photo, isDuplicate = false, onClick }: PhotoCardProps) {
  const selectedPhotoId = usePhotoStore((state) => state.selectedPhotoId);
  const setSelectedPhotoId = usePhotoStore((state) => state.setSelectedPhotoId);
  const isSelected = selectedPhotoId === photo.id;

  const handleClick = () => {
    setSelectedPhotoId(photo.id);
    onClick?.();
  };

  return (
    <div
      onClick={handleClick}
      className={`group relative aspect-square cursor-pointer overflow-hidden border-2 transition-all duration-200 ${
        isSelected
          ? 'border-amber-500 shadow-[0_0_0_2px_rgba(245,158,11,0.3)]'
          : isDuplicate
          ? 'border-amber-600/60 hover:border-amber-500'
          : 'border-neutral-800 hover:border-neutral-600'
      } ${isDuplicate ? 'ring-2 ring-amber-500/30' : ''}`}
    >
      {photo.thumbnail ? (
        <img
          src={photo.thumbnail}
          alt={photo.fileName}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-neutral-900">
          <span className="font-mono text-xs text-neutral-600">
            {photo.fileName.slice(-12)}
          </span>
        </div>
      )}

      {isDuplicate && (
        <div className="absolute right-1 top-1 bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-neutral-950">
          重复
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-neutral-950/90 via-neutral-950/50 to-transparent p-2">
        <p className="truncate font-mono text-[10px] text-neutral-300">
          {photo.year || '未知年份'}
        </p>
        <p className="truncate font-mono text-[9px] text-neutral-500">
          {photo.fileName}
        </p>
      </div>
    </div>
  );
}
